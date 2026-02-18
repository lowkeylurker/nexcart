import { useQuery } from '@tanstack/react-query'

import { getPublicSellerProfileApi } from './user.service'

export const userKeys = {
  all: ['users'] as const,
  sellerPublicProfile: (sellerId?: string) =>
    [...userKeys.all, 'seller-profile', sellerId ?? 'unknown'] as const
}

export const usePublicSellerProfileQuery = (sellerId?: string) =>
  useQuery({
    queryKey: userKeys.sellerPublicProfile(sellerId),
    queryFn: () => getPublicSellerProfileApi(String(sellerId)),
    enabled: !!sellerId
  })
