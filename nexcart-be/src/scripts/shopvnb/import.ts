import { Prisma, ShopStatus } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'
import { serializableTransaction } from 'prisma/serializable-transaction'

import { ApprovedProduct, SourceProduct } from './normalize'

type Database = {
  [Table in
    | 'brand'
    | 'category'
    | 'shop'
    | 'product'
    | 'productVariant'
    | 'inventoryItem']: Pick<Prisma.TransactionClient[Table], 'findMany'>
}
type SourceRow = Pick<
  SourceProduct,
  'externalId' | 'url' | 'scope' | 'gallery' | 'categorySlug' | 'variantHints'
> & {
  issues: (string | false)[]
  sourceSizes?: string[]
}

export function assertReviewedSources(
  rows: ApprovedProduct[],
  snapshot: SourceRow[]
) {
  const byId = new Map(snapshot.map((row) => [row.externalId, row]))
  for (const row of rows) {
    const source = byId.get(row.externalId)
    if (
      !source ||
      source.scope !== 'badminton' ||
      source.issues.includes('conflicting_source_identity') ||
      row.url !== source.url
    ) {
      throw new Error(`Invalid approved badminton source: ${row.externalId}`)
    }
    const images = new Set(source.gallery)
    if (
      !images.has(row.imageUrl) ||
      row.variants.some((variant) => !images.has(variant.imageUrl))
    ) {
      throw new Error(`Image outside verified source for ${row.externalId}`)
    }
    if (
      source.categorySlug
        ? row.categorySlug !== source.categorySlug
        : !row.categoryMappingNote
    ) {
      throw new Error(
        `Missing or conflicting badminton category for ${row.externalId}`
      )
    }
    const publicVariants = new Set(
      source.variantHints.flatMap(({ sku, externalId }) =>
        [sku, externalId].filter(Boolean)
      )
    )
    const singleVariant =
      row.singleVariantConfirmed &&
      source.variantHints.length <= 1 &&
      (source.sourceSizes?.length ?? 0) <= 1 &&
      row.variants.length === 1 &&
      row.variants[0].externalKey === 'default'
    if (
      !singleVariant &&
      row.variants.some(({ externalKey }) => !publicVariants.has(externalKey))
    ) {
      throw new Error(
        `Variation lacks a public SKU or explicit single configuration for ${row.externalId}`
      )
    }
  }
}

const skuFor = (row: ApprovedProduct) => `SVNB-${row.externalId}`
const variantSku = (sku: string, externalKey: string) =>
  `${sku}-V-${externalKey.toUpperCase()}`

export async function planImport(
  db: Database,
  rows: ApprovedProduct[],
  protectedIds: Set<string>
) {
  const protectedRows = rows.filter(({ externalId }) =>
    protectedIds.has(externalId)
  )
  const candidates = rows.filter(
    ({ externalId }) => !protectedIds.has(externalId)
  )
  const skus = candidates.map(skuFor)
  const variantSkus = candidates.flatMap((row) =>
    row.variants.map(({ externalKey }) => variantSku(skuFor(row), externalKey))
  )
  if (new Set(variantSkus).size !== variantSkus.length)
    throw new Error('Variant SKU collision within manifest')
  const [brands, categories, shops, existing, variants, stock] =
    await Promise.all([
      db.brand.findMany({
        where: {
          slug: { in: [...new Set(candidates.map((row) => row.brandSlug))] }
        }
      }),
      db.category.findMany({
        where: {
          slug: { in: [...new Set(candidates.map((row) => row.categorySlug))] }
        }
      }),
      db.shop.findMany({
        where: { isDeleted: false, status: ShopStatus.ACTIVE },
        take: 2,
        select: { id: true }
      }),
      db.product.findMany({
        where: {
          OR: [
            { sku: { in: skus } },
            { slug: { in: candidates.map((row) => row.slug) } }
          ]
        },
        select: { id: true, sku: true, slug: true, isDeleted: true }
      }),
      db.productVariant.findMany({
        where: { sku: { in: variantSkus } },
        select: { sku: true, productId: true }
      }),
      db.inventoryItem.findMany({
        where: { sku: { in: variantSkus } },
        select: { sku: true, productId: true }
      })
    ])
  const bySku = new Map(existing.map((row) => [row.sku, row]))
  const bySlug = new Map(existing.map((row) => [row.slug, row]))
  const brandBySlug = new Map(brands.map((row) => [row.slug, row]))
  const categoryBySlug = new Map(categories.map((row) => [row.slug, row]))
  const variantOwners = new Map(variants.map((row) => [row.sku, row.productId]))
  const stockOwners = new Map(stock.map((row) => [row.sku, row.productId]))
  const accepted: ApprovedProduct[] = []
  const matched: { externalId: string; productId: number; sku: string }[] = []
  const conflicts: { externalId: string; reason: string }[] = []

  for (const row of candidates) {
    const sku = skuFor(row)
    const skuMatch = bySku.get(sku)
    const slugMatch = bySlug.get(row.slug)
    const brand = brandBySlug.get(row.brandSlug)
    const category = categoryBySlug.get(row.categorySlug)
    const reject = (reason: string) =>
      conflicts.push({ externalId: row.externalId, reason })
    const expectedVariants = row.variants.map(({ externalKey }) =>
      variantSku(sku, externalKey)
    )
    if (skuMatch && skuMatch.id === slugMatch?.id && !skuMatch.isDeleted) {
      if (
        expectedVariants.every(
          (variant) =>
            variantOwners.get(variant) === skuMatch.id &&
            stockOwners.get(variant) === String(skuMatch.id)
        )
      ) {
        matched.push({
          externalId: row.externalId,
          productId: skuMatch.id,
          sku
        })
      } else {
        reject('Existing product has missing or unrelated variant/inventory')
      }
    } else if (skuMatch || slugMatch) {
      reject('Existing product SKU/slug or soft-deleted row')
    } else if (
      expectedVariants.some(
        (variant) => variantOwners.has(variant) || stockOwners.has(variant)
      )
    ) {
      reject('Existing variant/inventory SKU')
    } else if (
      brand?.isDeleted ||
      (brand && brand.name.toLowerCase() !== row.brand.toLowerCase())
    ) {
      reject('Brand mapping conflicts with existing brand')
    } else if (!category?.isLeaf || category.isDeleted) {
      reject('Expected an existing active leaf category')
    } else if (shops.length !== 1) {
      reject('Expected one active NexCart shop')
    } else {
      accepted.push(row)
    }
  }

  return {
    accepted,
    matched,
    conflicts,
    protectedIds: protectedRows.map((row) => row.externalId),
    brandBySlug,
    categoryBySlug,
    shopId: shops[0]?.id
  }
}

export async function applyImportBatch(
  prisma: PrismaService,
  rows: ApprovedProduct[],
  protectedIds: Set<string>
) {
  return serializableTransaction(prisma, async (tx) => {
    const plan = await planImport(tx, rows, protectedIds)
    if (plan.conflicts.length) {
      throw new Error(
        'Import batch conflicts: ' + JSON.stringify(plan.conflicts)
      )
    }
    const created: { externalId: string; productId: number; sku: string }[] = []
    for (const row of plan.accepted) {
      const brand =
        plan.brandBySlug.get(row.brandSlug) ??
        (await tx.brand.create({
          data: { name: row.brand, slug: row.brandSlug }
        }))
      plan.brandBySlug.set(row.brandSlug, brand)
      const category = plan.categoryBySlug.get(row.categorySlug)
      if (!category || plan.shopId === undefined)
        throw new Error('Catalog mapping changed during import')
      const shopId = plan.shopId
      const sku = skuFor(row)
      const variants = row.variants.map(({ externalKey, ...record }) => ({
        ...record,
        sku: variantSku(sku, externalKey),
        discount: 0,
        shopProductVariants: { create: { shopId, stockQuantity: 0 } }
      }))
      const product = await tx.product.create({
        data: {
          sku,
          slug: row.slug,
          name: row.name,
          description: row.description,
          thumbnailUrl: row.imageUrl,
          sourceImageUrl: row.imageUrl,
          brandId: brand.id,
          categoryId: category.id,
          sold: 0,
          rating: 0,
          specifications: { create: row.specs },
          productVariants: { create: variants }
        },
        select: { id: true }
      })
      await tx.inventoryItem.createMany({
        data: variants.map((item) => ({
          sku: item.sku,
          productId: String(product.id),
          quantity: 0,
          reserved: 0
        }))
      })
      created.push({ externalId: row.externalId, productId: product.id, sku })
    }
    return { created, matched: plan.matched, protectedIds: plan.protectedIds }
  })
}
