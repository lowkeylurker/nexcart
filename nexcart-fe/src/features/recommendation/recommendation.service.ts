import http from '@/lib/http'

export const RECOMMENDATION_API_PREFIX = '/recommendations'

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

export interface RecommendationResponse {
  success: boolean
  data: RecommendedProduct[]
  meta: {
    count: number
    sourceProductId?: number
    basedOnHistory?: boolean
    historyCount?: number
  }
}

export type RawRecommendationPayload =
  | RecommendedProduct[]
  | RecommendationResponse

function unwrapRecommendations(
  payload: RawRecommendationPayload | undefined
): RecommendedProduct[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  return Array.isArray(payload.data) ? payload.data : []
}

/**
 * Get similar products for a given product ID
 */
export const getSimilarProductsApi = async (
  productId: number,
  limit: number = 8
): Promise<RecommendedProduct[]> => {
  const response = await http.get<RawRecommendationPayload>(
    `${RECOMMENDATION_API_PREFIX}/similar/${productId}?limit=${limit}`
  )
  return unwrapRecommendations(response.data)
}

/**
 * Get personalized recommendations based on browsing history
 */
export const getForYouRecommendationsApi = async (
  recentIds: number[],
  limit: number = 8
): Promise<RecommendedProduct[]> => {
  const response = await http.post<RawRecommendationPayload>(
    `${RECOMMENDATION_API_PREFIX}/for-you`,
    { recentIds, limit }
  )
  return unwrapRecommendations(response.data)
}

/**
 * Get best-selling products
 */
export const getBestSellersApi = async (
  limit: number = 8
): Promise<RecommendedProduct[]> => {
  const response = await http.get<RawRecommendationPayload>(
    `${RECOMMENDATION_API_PREFIX}/best-sellers?limit=${limit}`
  )
  return unwrapRecommendations(response.data)
}
