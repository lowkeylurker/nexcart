import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addNewShopApi,
  checkFollowingApi,
  followShopApi,
  getShopCouponsApi,
  getShopProductsApi,
  getShopPublicProfileApi,
  getShopsApi,
  unfollowShopApi
} from './shop.service'

export const shopKeys = {
  all: ['shops'] as const,
  list: () => [...shopKeys.all, 'list'] as const,
  publicProfile: (sellerId?: string) =>
    [...shopKeys.all, 'public-profile', sellerId ?? 'unknown'] as const,
  products: (sellerId?: string, params?: Record<string, unknown>) =>
    [...shopKeys.all, 'products', sellerId ?? 'unknown', params ?? {}] as const,
  coupons: (sellerId?: string) =>
    [...shopKeys.all, 'coupons', sellerId ?? 'unknown'] as const,
  following: (sellerId?: string) =>
    [...shopKeys.all, 'following', sellerId ?? 'unknown'] as const
}

export const useShopsQuery = () =>
  useQuery({
    queryKey: shopKeys.list(),
    queryFn: () => getShopsApi()
  })

export const useShopPublicProfileQuery = (sellerId?: string) =>
  useQuery({
    queryKey: shopKeys.publicProfile(sellerId),
    queryFn: () => getShopPublicProfileApi(String(sellerId)),
    enabled: !!sellerId
  })

export const useShopProductsQuery = (
  sellerId?: string,
  params?: {
    page?: number
    limit?: number
    sort?: 'newest' | 'popular' | 'price_asc' | 'price_desc' | 'best_selling'
    categoryId?: number
    search?: string
  }
) =>
  useQuery({
    queryKey: shopKeys.products(sellerId, params),
    queryFn: () => getShopProductsApi(String(sellerId), params),
    enabled: !!sellerId
  })

export const useShopCouponsQuery = (sellerId?: string) =>
  useQuery({
    queryKey: shopKeys.coupons(sellerId),
    queryFn: () => getShopCouponsApi(String(sellerId)),
    enabled: !!sellerId
  })

export const useCheckFollowingQuery = (sellerId?: string) =>
  useQuery({
    queryKey: shopKeys.following(sellerId),
    queryFn: () => checkFollowingApi(String(sellerId)),
    enabled: !!sellerId
  })

export const useAddShopMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: addNewShopApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.list() })
    }
  })
}

export const useFollowShopMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sellerId: string) => followShopApi(sellerId),
    onSuccess: (_data, sellerId) => {
      queryClient.invalidateQueries({
        queryKey: shopKeys.following(sellerId)
      })
    }
  })
}

export const useUnfollowShopMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sellerId: string) => unfollowShopApi(sellerId),
    onSuccess: (_data, sellerId) => {
      queryClient.invalidateQueries({
        queryKey: shopKeys.following(sellerId)
      })
    }
  })
}
