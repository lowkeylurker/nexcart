import { PrismaService } from 'prisma/prisma.service'

import { applyImportBatch, assertReviewedSources, planImport } from './import'
import { ApprovedProduct, manifestSchema } from './normalize'

const row: ApprovedProduct = {
  externalId: '80',
  url: 'https://shopvnb.com/vot-cau-long-demo.html',
  slug: 'vot-cau-long-demo',
  name: 'Vợt cầu lông Demo',
  description: 'Mẫu vợt thử nghiệm 4U.',
  brand: 'Yonex',
  brandSlug: 'yonex',
  categorySlug: 'vot-cau-long',
  imageUrl: 'https://cdn.shopvnb.com/uploads/gallery/demo.webp',
  specs: [{ field: 'Trọng lượng / Cán', content: '4U / G5' }],
  variants: [
    {
      externalKey: 'G5',
      name: 'G5',
      price: 600000,
      imageUrl: 'https://cdn.shopvnb.com/uploads/gallery/demo.webp',
      weight: 250,
      length: 78,
      width: 30,
      height: 8
    }
  ]
}

function mockDatabase() {
  return {
    brand: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: 1, slug: 'yonex', name: 'Yonex', isDeleted: false }
        ]),
      create: jest.fn()
    },
    category: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: 2, slug: 'vot-cau-long', isLeaf: true, isDeleted: false }
        ])
    },
    shop: { findMany: jest.fn().mockResolvedValue([{ id: 3 }]) },
    product: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 99 })
    },
    productVariant: { findMany: jest.fn().mockResolvedValue([]) },
    inventoryItem: {
      findMany: jest.fn().mockResolvedValue([]),
      createMany: jest.fn().mockResolvedValue({ count: 1 })
    }
  }
}

describe('ShopVNB additive import', () => {
  it('preserves the protected sample as established by the fixture IDs', async () => {
    const db = mockDatabase()
    const result = await planImport(db, [row], new Set(['80']))
    expect(result.accepted).toEqual([])
    expect(result.protectedIds).toEqual(['80'])
    expect(db.product.create).not.toHaveBeenCalled()
  })

  it('reports collisions with soft-deleted slugs and orphan inventory', async () => {
    const db = mockDatabase()
    db.product.findMany.mockResolvedValue([
      { id: 2, sku: 'OTHER', slug: row.slug, isDeleted: true }
    ])
    const collision = await planImport(db, [row], new Set())
    expect(collision.accepted).toEqual([])
    expect(collision.conflicts[0].reason).toContain('soft-deleted')
    db.product.findMany.mockResolvedValue([])
    db.inventoryItem.findMany.mockResolvedValue([{ sku: 'SVNB-80-V-G5' }])
    await expect(planImport(db, [row], new Set())).resolves.toMatchObject({
      accepted: [],
      conflicts: [
        { externalId: '80', reason: 'Existing variant/inventory SKU' }
      ]
    })
  })

  it('creates catalog and 0 stock inside one transaction, then skips the same product on rerun', async () => {
    const db = mockDatabase()
    const prisma = {
      $transaction: jest.fn((fn: (tx: typeof db) => Promise<unknown>) => fn(db))
    } as unknown as PrismaService
    const result = await applyImportBatch(prisma, [row], new Set())
    expect(result.created).toEqual([
      { externalId: '80', productId: 99, sku: 'SVNB-80' }
    ])
    expect(db.inventoryItem.createMany).toHaveBeenCalledWith({
      data: [{ productId: '99', sku: 'SVNB-80-V-G5', quantity: 0, reserved: 0 }]
    })
    db.product.findMany.mockResolvedValue([
      { id: 99, sku: 'SVNB-80', slug: row.slug, isDeleted: false }
    ])
    db.productVariant.findMany.mockResolvedValue([
      { sku: 'SVNB-80-V-G5', productId: 99 }
    ])
    db.inventoryItem.findMany.mockResolvedValue([
      { sku: 'SVNB-80-V-G5', productId: '99' }
    ])
    const retry = await applyImportBatch(prisma, [row], new Set())
    expect(retry).toMatchObject({
      matched: [{ externalId: '80', productId: 99, sku: 'SVNB-80' }],
      created: []
    })
    expect(db.product.create).toHaveBeenCalledTimes(1)
  })

  it('rejects a failed inventory write rather than completing the transaction', async () => {
    const db = mockDatabase()
    db.inventoryItem.createMany.mockRejectedValue(
      new Error('inventory insert failed')
    )
    const success = jest.fn()
    const prisma = {
      $transaction: jest.fn(async (fn: (tx: typeof db) => Promise<unknown>) => {
        const result = await fn(db)
        success()
        return result
      })
    } as unknown as PrismaService
    await expect(applyImportBatch(prisma, [row], new Set())).rejects.toThrow(
      'inventory insert failed'
    )
    expect(success).not.toHaveBeenCalled()
  })

  it('rejects out-of-scope approvals and images not present on the source', () => {
    expect(() => assertReviewedSources([row], [])).toThrow(
      'Invalid approved badminton source'
    )
    expect(() =>
      assertReviewedSources(
        [row],
        [
          {
            externalId: '80',
            url: row.url,
            scope: 'badminton',
            issues: [],
            gallery: [],
            categorySlug: 'vot-cau-long',
            variantHints: []
          }
        ]
      )
    ).toThrow('Image outside verified source')
    expect(
      manifestSchema.safeParse({
        version: 1,
        scope: 'badminton',
        approval: 'pending',
        products: [row]
      }).success
    ).toBe(false)
  })

  it('requires category and variant evidence before accepting a reviewed record', () => {
    const source = {
      externalId: row.externalId,
      url: row.url,
      scope: 'badminton' as const,
      categorySlug: 'vot-cau-long' as const,
      gallery: [row.imageUrl],
      issues: [],
      variantHints: []
    }
    expect(() =>
      assertReviewedSources(
        [{ ...row, categorySlug: 'giay-cau-long' }],
        [source]
      )
    ).toThrow('conflicting badminton category')
    expect(() => assertReviewedSources([row], [source])).toThrow(
      'Variation lacks a public SKU'
    )
    const single: ApprovedProduct = {
      ...row,
      singleVariantConfirmed: true,
      variants: [{ ...row.variants[0], externalKey: 'default' }]
    }
    expect(() => assertReviewedSources([single], [source])).not.toThrow()
    expect(() =>
      assertReviewedSources(
        [single],
        [{ ...source, sourceSizes: ['36', '37'] }]
      )
    ).toThrow('Variation lacks a public SKU')
  })
})
