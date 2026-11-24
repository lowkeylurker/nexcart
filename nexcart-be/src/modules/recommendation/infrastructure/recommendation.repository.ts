import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface RecommendedProduct {
  id: number
  name: string
  slug: string
  thumbnailUrl: string | null
  description: string
  categoryId: number | null
  brandId: number | null
  sellerId: string | null
  minPrice: number | null
  maxPrice: number | null
  avgRating: number | null
  totalReviews: number | null
}

/**
 * Repository for product recommendations using pgvector
 */
@Injectable()
export class RecommendationRepository {
  private readonly logger = new Logger(RecommendationRepository.name)

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find similar products by vector similarity
   * @param vector - Query embedding vector (768 dimensions)
   * @param excludeId - Product ID to exclude (the current product)
   * @param limit - Maximum number of results
   */
  async findSimilarByVector(
    vector: number[],
    excludeId: number,
    limit: number = 8
  ): Promise<RecommendedProduct[]> {
    try {
      const vectorString = `[${vector.join(',')}]`

      const results = await this.prisma.$queryRaw<RecommendedProduct[]>`
        SELECT
          p.id,
          p.name,
          p.slug,
          p.thumbnail_url as "thumbnailUrl",
          p.description,
          p.category_id as "categoryId",
          p.brand_id as "brandId",
          p.seller_id as "sellerId",
          MIN(pv.price) as "minPrice",
          MAX(pv.price) as "maxPrice",
          AVG(r.rating)::float as "avgRating",
          COUNT(DISTINCT r.id)::int as "totalReviews"
        FROM product_embeddings pe
        JOIN products p ON pe.product_id = p.id
        LEFT JOIN product_variants pv ON p.id = pv.product_id
        LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false
        WHERE p.is_deleted = false
          AND p.id != ${excludeId}
        GROUP BY p.id, pe.vector
        ORDER BY pe.vector <=> ${vectorString}::vector
        LIMIT ${limit}
      `

      this.logger.debug(
        `Found ${results.length} similar products for ID ${excludeId}`
      )
      return results
    } catch (error) {
      this.logger.error(`Vector search failed: ${(error as Error).message}`)
      throw error
    }
  }

  /**
   * Find similar products by product ID
   * Uses the product's existing embedding vector
   * @param productId - Source product ID
   * @param limit - Maximum number of results
   */
  async findSimilarById(
    productId: number,
    limit: number = 8
  ): Promise<RecommendedProduct[]> {
    try {
      // Check if embedding exists for this product via raw SQL
      const embeddingCheck = await this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM product_embeddings WHERE product_id = ${productId}
      `

      if (!embeddingCheck.length || embeddingCheck[0].count === BigInt(0)) {
        this.logger.warn(
          `No embedding found for product ${productId}, falling back to category-based`
        )
        return this.fallbackByCategoryOrBrand(productId, limit)
      }

      // Parse the vector from the database (stored as Unsupported type)
      // We need to fetch it via raw query to get the actual values
      const vectorResult = await this.prisma.$queryRaw<{ vector: string }[]>`
        SELECT vector::text as vector
        FROM product_embeddings
        WHERE product_id = ${productId}
      `

      if (!vectorResult.length) {
        return this.fallbackByCategoryOrBrand(productId, limit)
      }

      // Parse vector string "[0.1,0.2,...]" to number array
      const vectorString = vectorResult[0].vector
      const vector = JSON.parse(vectorString) as number[]

      return this.findSimilarByVector(vector, productId, limit)
    } catch (error) {
      this.logger.error(
        `findSimilarById failed for product ${productId}: ${(error as Error).message}`
      )
      return this.fallbackByCategoryOrBrand(productId, limit)
    }
  }

  /**
   * Fallback: Find products by same category or brand
   */
  private async fallbackByCategoryOrBrand(
    productId: number,
    limit: number
  ): Promise<RecommendedProduct[]> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { categoryId: true, brandId: true }
    })

    if (!product) {
      return []
    }

    const results = await this.prisma.$queryRaw<RecommendedProduct[]>`
      SELECT
        p.id,
        p.name,
        p.slug,
        p.thumbnail_url as "thumbnailUrl",
        p.description,
        p.category_id as "categoryId",
        p.brand_id as "brandId",
        p.seller_id as "sellerId",
        MIN(pv.price) as "minPrice",
        MAX(pv.price) as "maxPrice",
        AVG(r.rating)::float as "avgRating",
        COUNT(DISTINCT r.id)::int as "totalReviews"
      FROM products p
      LEFT JOIN product_variants pv ON p.id = pv.product_id
      LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false
      WHERE p.is_deleted = false
        AND p.id != ${productId}
        AND (p.category_id = ${product.categoryId} OR p.brand_id = ${product.brandId})
      GROUP BY p.id
      ORDER BY RANDOM()
      LIMIT ${limit}
    `

    return results
  }

  /**
   * Get best-selling products (fallback for new users)
   * @param limit - Maximum number of results
   */
  async getBestSellers(limit: number = 8): Promise<RecommendedProduct[]> {
    try {
      const results = await this.prisma.$queryRaw<RecommendedProduct[]>`
        SELECT
          p.id,
          p.name,
          p.slug,
          p.thumbnail_url as "thumbnailUrl",
          p.description,
          p.category_id as "categoryId",
          p.brand_id as "brandId",
          p.seller_id as "sellerId",
          MIN(pv.price) as "minPrice",
          MAX(pv.price) as "maxPrice",
          AVG(r.rating)::float as "avgRating",
          COUNT(DISTINCT r.id)::int as "totalReviews",
          COALESCE(SUM(oi.quantity), 0) as "totalSold"
        FROM products p
        LEFT JOIN product_variants pv ON p.id = pv.product_id
        LEFT JOIN order_items oi ON pv.id = oi.product_variant_id
        LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false
        WHERE p.is_deleted = false
        GROUP BY p.id
        ORDER BY "totalSold" DESC, "avgRating" DESC NULLS LAST
        LIMIT ${limit}
      `

      return results
    } catch (error) {
      this.logger.error(`getBestSellers failed: ${(error as Error).message}`)
      throw error
    }
  }

  /**
   * Find products similar to multiple product IDs (average vector approach)
   * @param productIds - Array of product IDs
   * @param limit - Maximum number of results
   */
  async findSimilarByMultipleIds(
    productIds: number[],
    limit: number = 8
  ): Promise<RecommendedProduct[]> {
    if (productIds.length === 0) {
      return this.getBestSellers(limit)
    }

    // Use the last viewed product for simplicity
    const lastViewedId = productIds[0]
    return this.findSimilarById(lastViewedId, limit)
  }
}
