import { Prisma, PrismaClient } from '@prisma/client'
import { config } from 'dotenv'
import { z } from 'zod'

import { approvedImage } from './normalize'

const payloadSchema = z.object({
  scope: z.literal('badminton'),
  name: z.string().trim().min(1),
  brand: z.string().trim().min(1),
  brandSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  categorySlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  imageUrl: z.string().nullable(),
  sourcePrice: z.number().int().positive().nullable(),
  sku: z.string().nullable(),
  specs: z.array(
    z.object({
      field: z.string().trim().min(1),
      content: z.string().trim().min(1)
    })
  )
})

const textOnly = (text: string) => text.replace(/[<>]/g, '').trim()
const normalizeBrand = (slug: string) => (slug === 'lining' ? 'li-ning' : slug)
const referencePriceField = 'Giá tham khảo từ VNB'
const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND'
})

export async function publishReferences(
  tx: Prisma.TransactionClient,
  apply: boolean
) {
  const source = await tx.$queryRaw<
    {
      source_product_id: string
      source_url: string
      payload: Prisma.JsonValue
    }[]
  >`
    SELECT source_product_id, source_url, payload
    FROM shopvnb_staging.products
    ORDER BY source_product_id
  `
  if (!source.length) throw new Error('The badminton staging table is empty')

  const skus = source.map(({ source_product_id: id }) => `SVNB-${id}`)
  const existing = await tx.product.findMany({
    where: { sku: { in: skus } },
    select: { sku: true, isDeleted: true }
  })
  const existingSkus = new Set(existing.map(({ sku }) => sku))
  const archived = existing.filter(({ isDeleted }) => isDeleted).length
  const categories = await tx.category.findMany({
    where: { isDeleted: false, isLeaf: true },
    select: { id: true, name: true, slug: true }
  })
  const categoryBySlug = new Map(
    categories.map((category) => [category.slug, category])
  )
  const rows = source.flatMap(
    ({ source_product_id: id, source_url: url, payload }) => {
      const sku = `SVNB-${id}`
      if (existingSkus.has(sku)) return []
      if (!/^\d{1,20}$/.test(id)) throw new Error('Invalid VNB source ID')
      const parsedUrl = new URL(url)
      if (
        parsedUrl.origin !== 'https://shopvnb.com' ||
        !/^\/[a-z\d][a-z\d-]*\.html$/.test(parsedUrl.pathname)
      ) {
        throw new Error(`Invalid VNB product URL for ${id}`)
      }

      const product = payloadSchema.parse(payload)
      const category = categoryBySlug.get(product.categorySlug)
      if (!category) throw new Error(`Inactive or missing category for ${sku}`)
      const name = textOnly(product.name)
      const brand = textOnly(product.brand)
      if (!name || !brand) throw new Error(`Invalid name or brand for ${sku}`)

      const specs = product.specs
        .map(({ field, content }) => ({
          field: textOnly(field),
          content: textOnly(content)
        }))
        .filter(({ field, content }) => field && content)
      if (product.sku && textOnly(product.sku)) {
        specs.push({
          field: 'Mã tham chiếu VNB',
          content: textOnly(product.sku)
        })
      }
      if (product.sourcePrice) {
        specs.push({
          field: referencePriceField,
          content: currency.format(product.sourcePrice)
        })
      }
      const facts = specs
        .filter(
          ({ field }) =>
            field !== referencePriceField && field !== 'Mã tham chiếu VNB'
        )
        .slice(0, 3)
        .map(({ field, content }) => `${field}: ${content}.`)
        .join(' ')
      const description = [
        `${name} thuộc nhóm ${category.name.toLowerCase()} của ${brand}.`,
        facts,
        'Thông tin tham khảo từ ShopVNB. NexCart hiện chưa có hàng.'
      ]
        .filter(Boolean)
        .join(' ')

      return [
        {
          sku,
          slug: parsedUrl.pathname.slice(1, -5),
          name,
          description,
          categoryId: category.id,
          brand,
          brandSlug: normalizeBrand(product.brandSlug),
          imageUrl: product.imageUrl && approvedImage(product.imageUrl, url),
          specs
        }
      ]
    }
  )

  const slugs = rows.map(({ slug }) => slug)
  if (new Set(slugs).size !== rows.length)
    throw new Error('Duplicate source slugs')
  const conflicting = await tx.product.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true }
  })
  if (conflicting.length) {
    throw new Error(
      'Conflicting catalog slugs: ' +
        conflicting.map(({ slug }) => slug).join(', ')
    )
  }

  const brandNames = new Map(
    rows.map(({ brandSlug, brand }) => [brandSlug, brand])
  )
  const brands = await tx.brand.findMany({
    where: { slug: { in: [...brandNames.keys()] } },
    select: { id: true, slug: true, isDeleted: true }
  })
  const brandBySlug = new Map(brands.map((brand) => [brand.slug, brand]))
  if (brands.some(({ isDeleted }) => isDeleted)) {
    throw new Error('An imported brand conflicts with an archived brand')
  }

  const created: { id: number; sku: string }[] = []
  if (apply && rows.length) {
    for (const [slug, name] of brandNames) {
      if (!brandBySlug.has(slug)) {
        brandBySlug.set(slug, await tx.brand.create({ data: { slug, name } }))
      }
    }
    for (let index = 0; index < rows.length; index += 100) {
      const batch = rows.slice(index, index + 100)
      const products = await tx.product.createManyAndReturn({
        data: batch.map((row) => ({
          sku: row.sku,
          slug: row.slug,
          name: row.name,
          description: row.description,
          thumbnailUrl: row.imageUrl || '',
          sourceImageUrl: row.imageUrl || null,
          rating: 0,
          sold: 0,
          categoryId: row.categoryId,
          brandId: brandBySlug.get(row.brandSlug)!.id
        })),
        select: { id: true, sku: true }
      })
      const ids = new Map(products.map(({ id, sku }) => [sku, id]))
      await tx.productSpecification.createMany({
        data: batch.flatMap(({ sku, specs }) =>
          specs.map((spec) => ({ ...spec, productId: ids.get(sku)! }))
        )
      })
      created.push(...products)
    }
  }

  return {
    staged: source.length,
    existing: existing.length,
    archived,
    [apply ? 'created' : 'wouldCreate']: rows.length,
    withoutSourceImage: rows.filter(({ imageUrl }) => !imageUrl).length,
    firstCreated: created[0]?.sku
  }
}

async function main() {
  const mode = process.argv[2]
  if (mode !== '--dry-run' && mode !== '--apply') {
    throw new Error('Use --dry-run or --apply')
  }
  config({ quiet: true })
  const target = new URL(process.env.DATABASE_URL ?? '')
  if (
    !['localhost', '127.0.0.1'].includes(target.hostname) ||
    target.pathname !== '/nexcart' ||
    (target.searchParams.get('schema') ?? 'public') !== 'public'
  ) {
    throw new Error('This command targets only the local NexCart catalog')
  }

  const prisma = new PrismaClient()
  try {
    const result = await prisma.$transaction(
      (tx) => publishReferences(tx, mode === '--apply'),
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 30000
      }
    )
    process.stdout.write(JSON.stringify(result) + '\n')
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    process.stderr.write(
      (error instanceof Error
        ? error.message
        : 'Catalog reference import failed') + '\n'
    )
    process.exitCode = 1
  })
}
