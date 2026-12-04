import 'dotenv/config'

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { PrismaClient, ShopStatus } from '@prisma/client'
import { z } from 'zod'

const rowSchema = z.object({
  source_product_id: z.string().regex(/^\d+$/),
  source_sku: z.string().min(1),
  name: z.string().min(1),
  brand: z.literal('Yonex'),
  nexcart_category_slug: z.literal('vot-cau-long'),
  source_slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  source_url: z
    .string()
    .url()
    .refine((url) => {
      const { protocol, hostname } = new URL(url)
      return protocol === 'https:' && hostname === 'shopvnb.com'
    }),
  source_offer_price_vnd: z.number().int().positive().max(2147483647),
  weight: z.string().min(1),
  grip: z.string().nullable(),
  balance: z.string().nullable(),
  shaft_stiffness: z.string().nullable(),
  tension: z.string().nullable()
})

type SourceRow = z.infer<typeof rowSchema>

const editorialSchema = z.object({
  source_product_id: rowSchema.shape.source_product_id,
  source_url: rowSchema.shape.source_url,
  source_image_url: z
    .string()
    .url()
    .refine((url) => {
      const { protocol, host, pathname, search } = new URL(url)
      return (
        protocol === 'https:' &&
        host === 'shopvnb.com' &&
        /^\/uploads\/(gallery|san_pham)\//.test(pathname) &&
        !search
      )
    }),
  description: z.string().trim().min(1)
})

const sampleDirectory = resolve(__dirname, '../../artifacts/shopvnb-sample')
const placeholder = '/images/hero-racket.jpg'

function prepareProduct(
  row: SourceRow,
  editorial: z.infer<typeof editorialSchema>
) {
  const sku = `SVNB-${row.source_product_id}`
  const weightAndGrip = [row.weight, row.grip].filter(Boolean).join(' / ')
  const specs = [
    { field: 'Trọng lượng / Cán', content: weightAndGrip },
    { field: 'Điểm cân bằng', content: row.balance },
    { field: 'Độ cứng thân vợt', content: row.shaft_stiffness },
    { field: 'Sức căng', content: row.tension }
  ].flatMap(({ field, content }) => (content ? [{ field, content }] : []))
  const explicitMaximum = row.tension?.match(
    /tối đa\s+(\d+(?:[.,]\d+)?\s*(?:kg|lbs?))/i
  )?.[1]
  if (explicitMaximum) {
    specs.push({ field: 'Mức căng tối đa', content: explicitMaximum })
  }
  const weightRange = row.weight.match(/(\d+)\s*[-–]\s*(\d+)\s*g\b/i)
  if (!weightRange) {
    throw new Error(`Cannot determine a reference weight for ${sku}`)
  }
  const originalSeedDescription =
    [
      row.name,
      ...specs.slice(0, 4).map(({ field, content }) => `${field}: ${content}`),
      'Ảnh minh họa của NexCart'
    ].join('. ') + '.'
  const displayImage = new URL(editorial.source_image_url)
  displayImage.hostname = 'cdn.shopvnb.com'

  return {
    sku,
    slug: row.source_slug,
    name: row.name,
    description: editorial.description,
    previousEditorialDescription: `${editorial.description} Ảnh minh họa của NexCart.`,
    illustrationUrl: `/images/shopvnb-sample/${sku.toLowerCase()}.webp`,
    thumbnailUrl: displayImage.href,
    sourceImageUrl: editorial.source_image_url,
    originalSeedDescription,
    specs: [
      ...specs,
      { field: 'Mã tham chiếu ShopVNB', content: row.source_sku }
    ],
    variant: {
      sku: `${sku}-REF`,
      name: 'Cấu hình tham khảo',
      price: row.source_offer_price_vnd,
      weight: Math.round((Number(weightRange[1]) + Number(weightRange[2])) / 2)
    }
  }
}

async function main() {
  const [sampleJson, editorialJson] = await Promise.all([
    readFile(resolve(sampleDirectory, 'products.json'), 'utf8'),
    readFile(resolve(sampleDirectory, 'editorial.json'), 'utf8')
  ])
  const rows = z.array(rowSchema).nonempty().parse(JSON.parse(sampleJson))
  const editorial = z.array(editorialSchema).parse(JSON.parse(editorialJson))
  const editorialById = new Map(
    editorial.map((record) => [record.source_product_id, record])
  )
  if (editorialById.size !== rows.length || editorial.length !== rows.length) {
    throw new Error('Expected one editorial record per ShopVNB product')
  }
  const products = rows.map((row) => {
    const record = editorialById.get(row.source_product_id)
    if (!record || record.source_url !== row.source_url) {
      throw new Error(`Editorial source mismatch for ${row.source_product_id}`)
    }
    return prepareProduct(row, record)
  })
  for (const key of ['sku', 'slug'] as const) {
    if (
      new Set(products.map((product) => product[key])).size !== products.length
    ) {
      throw new Error(`Duplicate ${key} in the ShopVNB sample`)
    }
  }
  const dryRun = process.argv.includes('--dry-run')
  const prisma = new PrismaClient()

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const [shops, brand, category, existing] = await Promise.all([
          tx.shop.findMany({
            where: { isDeleted: false, status: ShopStatus.ACTIVE },
            select: { id: true },
            take: 2
          }),
          tx.brand.findUnique({ where: { slug: 'yonex', isDeleted: false } }),
          tx.category.findUnique({
            where: { slug: 'vot-cau-long', isDeleted: false }
          }),
          tx.product.findMany({
            where: {
              OR: [
                { sku: { in: products.map(({ sku }) => sku) } },
                { slug: { in: products.map(({ slug }) => slug) } }
              ]
            },
            select: {
              id: true,
              sku: true,
              slug: true,
              description: true,
              isDeleted: true,
              thumbnailUrl: true,
              sourceImageUrl: true,
              productVariants: {
                select: { id: true, sku: true, imageUrl: true }
              }
            }
          })
        ])
        const [shop] = shops
        if (shops.length !== 1 || !brand || !category) {
          throw new Error(
            'Expected one active shop, Yonex and the racket category'
          )
        }

        const bySku = new Map(existing.map((row) => [row.sku, row]))
        const bySlug = new Map(existing.map((row) => [row.slug, row]))
        const pending = products.filter(({ sku, slug }) => {
          if (bySku.has(sku) && bySku.get(sku) === bySlug.get(slug))
            return false
          if (bySku.has(sku) || bySlug.has(slug)) {
            throw new Error(`Catalog conflict for ${sku} / ${slug}`)
          }
          return true
        })

        const updates = products.flatMap((product) => {
          const row = bySku.get(product.sku)
          if (!row || row.isDeleted) return []

          const illustrations = [placeholder, product.illustrationUrl]
          const thumbnailUrl = illustrations.includes(row.thumbnailUrl)
            ? product.thumbnailUrl
            : undefined
          const usesSourcePhoto =
            thumbnailUrl || row.thumbnailUrl === product.thumbnailUrl
          const seededDescriptions = [
            product.originalSeedDescription,
            product.previousEditorialDescription
          ]
          const description =
            usesSourcePhoto && seededDescriptions.includes(row.description)
              ? product.description
              : undefined
          const sourceImageUrl = row.sourceImageUrl ?? product.sourceImageUrl
          const referenceVariant = row.productVariants.find(
            ({ sku, imageUrl }) =>
              sku === product.variant.sku && illustrations.includes(imageUrl)
          )
          const productVariants =
            referenceVariant && usesSourcePhoto
              ? {
                  update: {
                    where: { id: referenceVariant.id },
                    data: { imageUrl: product.thumbnailUrl }
                  }
                }
              : undefined

          if (
            !description &&
            sourceImageUrl === row.sourceImageUrl &&
            !thumbnailUrl &&
            !productVariants
          ) {
            return []
          }
          return [
            {
              id: row.id,
              data: {
                description,
                sourceImageUrl,
                thumbnailUrl,
                productVariants
              }
            }
          ]
        })

        if (!dryRun) {
          for (const { id, data } of updates) {
            await tx.product.update({ where: { id }, data })
          }
          for (const {
            sku,
            slug,
            name,
            description,
            thumbnailUrl,
            sourceImageUrl,
            specs,
            variant
          } of pending) {
            const product = await tx.product.create({
              data: {
                sku,
                slug,
                name,
                description,
                thumbnailUrl,
                sourceImageUrl,
                brandId: brand.id,
                categoryId: category.id,
                rating: 0,
                sold: 0,
                specifications: { create: specs },
                productVariants: {
                  create: {
                    ...variant,
                    discount: 0,
                    imageUrl: thumbnailUrl,
                    // Same reference dimensions as the existing racket fixture.
                    length: 68,
                    width: 24,
                    height: 4,
                    shopProductVariants: { create: { shopId: shop.id } }
                  }
                }
              }
            })

            await tx.inventoryItem.create({
              data: { productId: String(product.id), sku: variant.sku }
            })
          }
        }

        return {
          [dryRun ? 'wouldCreate' : 'created']: pending.length,
          [dryRun ? 'wouldUpdate' : 'updated']: updates.length,
          skipped: products.length - pending.length - updates.length
        }
      },
      { isolationLevel: 'Serializable' }
    )

    console.log('ShopVNB sample:', result)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
