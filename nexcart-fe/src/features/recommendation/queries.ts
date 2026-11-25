import { useQuery } from '@tanstack/react-query'

import {
  getBestSellersApi,
  getForYouRecommendationsApi,
  getSimilarProductsApi
} from './recommendation.service'

export const recommendationKeys = {
  all: ['recommendations'] as const,
  similar: (productId?: number, limit?: number) =>
    [
      ...recommendationKeys.all,
      'similar',
      productId ?? 'unknown',
      limit ?? 8
    ] as const,
  forYou: (recentIds?: number[], limit?: number) =>
    [
      ...recommendationKeys.all,
      'for-you',
      recentIds ?? [],
      limit ?? 8
    ] as const,
  bestSellers: (limit?: number) =>
    [...recommendationKeys.all, 'best-sellers', limit ?? 8] as const
}

export const useSimilarProductsQuery = (productId?: number, limit = 8) =>
  useQuery({
    queryKey: recommendationKeys.similar(productId, limit),
    queryFn: () => getSimilarProductsApi(Number(productId), limit),
    enabled: !!productId
  })

export const useForYouRecommendationsQuery = (
  recentIds: number[],
  limit = 8,
  enabled = true
) =>
  useQuery({
    queryKey: recommendationKeys.forYou(recentIds, limit),
    queryFn: () => getForYouRecommendationsApi(recentIds, limit),
    enabled
  })

export const useBestSellersQuery = (limit = 8) =>
  useQuery({
    queryKey: recommendationKeys.bestSellers(limit),
    queryFn: () => getBestSellersApi(limit)
  })
