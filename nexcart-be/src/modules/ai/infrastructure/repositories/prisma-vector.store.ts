import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface SimilarProduct {
  id: number
  name: string
  content: string
  similarity: number
  thumbnailUrl?: string
  slug?: string
}

/**
 * Vector Store Repository - Handles vector similarity search using pgvector
 */
@Injectable()
export class PrismaVectorStore {
  private readonly logger = new Logger(PrismaVectorStore.name)

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Search for similar products based on vector similarity
   * Uses cosine distance with pgvector
   * @param vector - Query embedding vector (768 dimensions)
   * @param limit - Maximum number of results to return
   * @returns Similar products sorted by similarity
   */
  async searchSimilar(
    vector: number[],
    limit: number = 5
  ): Promise<SimilarProduct[]> {
    try {
      // Convert vector array to PostgreSQL vector format
      const vectorString = `[${vector.join(',')}]`

      // Use raw SQL query with pgvector cosine distance operator (<=>)
      // 1 - distance = similarity (higher is better)
      const results = await this.prisma.$queryRaw<SimilarProduct[]>`
        SELECT
          p.id,
          p.name,
          p.thumbnail_url as "thumbnailUrl",
          p.slug,
          pe.content,
          (1 - (pe.vector <=> ${vectorString}::vector)) as similarity
        FROM product_embeddings pe
        JOIN products p ON pe.product_id = p.id
        WHERE p.is_deleted = false
        ORDER BY pe.vector <=> ${vectorString}::vector
        LIMIT ${limit}
      `

      this.logger.debug(`Found ${results.length} similar products`)
      return results
    } catch (error) {
      this.logger.error(`Vector search failed: ${(error as Error).message}`)
      throw error
    }
  }

  /**
   * Store embedding for a product
   * @param productId - Product ID
   * @param content - Text content that was embedded
   * @param vector - Embedding vector (768 dimensions)
   */
  async storeEmbedding(
    productId: number,
    content: string,
    vector: number[]
  ): Promise<void> {
    try {
      const vectorString = `[${vector.join(',')}]`

      // Upsert embedding - update if exists, create if not
      await this.prisma.$executeRaw`
        INSERT INTO product_embeddings (id, product_id, content, vector, created_at)
        VALUES (gen_random_uuid(), ${productId}, ${content}, ${vectorString}::vector, NOW())
        ON CONFLICT (product_id)
        DO UPDATE SET
          content = ${content},
          vector = ${vectorString}::vector,
          created_at = NOW()
      `

      this.logger.debug(`Stored embedding for product ${productId}`)
    } catch (error) {
      this.logger.error(
        `Failed to store embedding for product ${productId}: ${(error as Error).message}`
      )
      throw error
    }
  }

  /**
   * Delete embedding for a product
   * @param productId - Product ID
   */
  async deleteEmbedding(productId: number): Promise<void> {
    try {
      await this.prisma.$executeRaw`
        DELETE FROM product_embeddings WHERE product_id = ${productId}
      `
      this.logger.debug(`Deleted embedding for product ${productId}`)
    } catch (error) {
      this.logger.error(
        `Failed to delete embedding for product ${productId}: ${(error as Error).message}`
      )
      throw error
    }
  }

  /**
   * Get count of embedded products
   */
  async getEmbeddingCount(): Promise<number> {
    const result = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) as count FROM product_embeddings
    `
    return Number(result[0]?.count || 0)
  }
}
