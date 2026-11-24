import { PrismaService } from 'prisma/prisma.service'

import { RecommendationRepository } from './recommendation.repository'

describe('RecommendationRepository', () => {
  it('joins reviews via product_variants (pv.id = r.product_variant_id) across SQL queries', async () => {
    const capturedSql: string[] = []
    const queryRaw = jest
      .fn()
      .mockImplementation((strings: TemplateStringsArray) => {
        capturedSql.push(strings.join('?'))
        return Promise.resolve([])
      })

    const prisma = {
      $queryRaw: queryRaw,
      product: {
        findUnique: jest.fn().mockResolvedValue({ categoryId: 1, brandId: 2 })
      }
    } as unknown as PrismaService

    const repo = new RecommendationRepository(prisma)

    await repo.findSimilarByVector([0.1, 0.2], 1, 5)
    await repo.getBestSellers(5)
    await repo.findSimilarById(1, 5)

    const reviewQueries = capturedSql.filter((sql) => sql.includes('reviews'))
    expect(reviewQueries.length).toBeGreaterThanOrEqual(3)
    for (const sql of reviewQueries) {
      expect(sql).toContain('pv.id = r.product_variant_id')
      expect(sql).not.toContain('r.product_id')
    }
  })
})
