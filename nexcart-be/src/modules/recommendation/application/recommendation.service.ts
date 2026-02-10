import { Injectable, Logger } from '@nestjs/common'

import {
  RecommendationRepository,
  RecommendedProduct
} from '../infrastructure/recommendation.repository'

/**
 * Service for product recommendations
 */
@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name)

  constructor(
    private readonly recommendationRepository: RecommendationRepository
  ) {}

  /**
   * Get similar products for a given product
   * Used on Product Detail Page
   * @param productId - Source product ID
   * @param limit - Maximum results (default 8)
   */
  async getSimilarProducts(
    productId: number,
    limit: number = 8
  ): Promise<RecommendedProduct[]> {
    this.logger.debug(`Getting similar products for ID: ${productId}`)

    try {
      const products = await this.recommendationRepository.findSimilarById(
        productId,
        limit
      )

      this.logger.log(
        `Found ${products.length} similar products for ID: ${productId}`
      )
      return products
    } catch (error) {
      this.logger.error(
        `Failed to get similar products: ${(error as Error).message}`
      )
      return []
    }
  }

  /**
   * Get personalized recommendations based on user's browsing history
   * Used on Home Page - "Gợi ý cho bạn" section
   * @param recentProductIds - Array of recently viewed product IDs (newest first)
   * @param limit - Maximum results (default 8)
   */
  async getForYouRecommendations(
    recentProductIds: number[],
    limit: number = 8
  ): Promise<RecommendedProduct[]> {
    this.logger.debug(
      `Getting personalized recommendations for ${recentProductIds.length} recent products`
    )

    try {
      // If no history, return best sellers
      if (!recentProductIds || recentProductIds.length === 0) {
        this.logger.debug('No browsing history, returning best sellers')
        return this.recommendationRepository.getBestSellers(limit)
      }

      // Use the most recently viewed product for recommendations
      const lastViewedId = recentProductIds[0]
      const products = await this.recommendationRepository.findSimilarById(
        lastViewedId,
        limit
      )

      // Filter out products user already viewed
      const filteredProducts = products.filter(
        (p) => !recentProductIds.includes(p.id)
      )

      // If we filtered too many, get more from best sellers
      if (filteredProducts.length < limit / 2) {
        const bestSellers =
          await this.recommendationRepository.getBestSellers(limit)
        const additionalProducts = bestSellers.filter(
          (p) =>
            !recentProductIds.includes(p.id) &&
            !filteredProducts.find((fp) => fp.id === p.id)
        )

        return [...filteredProducts, ...additionalProducts].slice(0, limit)
      }

      this.logger.log(
        `Found ${filteredProducts.length} personalized recommendations`
      )
      return filteredProducts.slice(0, limit)
    } catch (error) {
      this.logger.error(
        `Failed to get personalized recommendations: ${(error as Error).message}`
      )
      // Fallback to best sellers on error
      return this.recommendationRepository.getBestSellers(limit)
    }
  }

  /**
   * Get best-selling products
   * Fallback for new users or when personalization fails
   * @param limit - Maximum results (default 8)
   */
  async getBestSellers(limit: number = 8): Promise<RecommendedProduct[]> {
    this.logger.debug('Getting best sellers')

    try {
      return await this.recommendationRepository.getBestSellers(limit)
    } catch (error) {
      this.logger.error(
        `Failed to get best sellers: ${(error as Error).message}`
      )
      return []
    }
  }
}
