import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createProductApi,
  getProductDetailsApi,
  getProductsApi,
  getProductsWithFiltersApi,
  getSellerProductsApi
} from './product.service'

export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params?: string) => [...productKeys.lists(), params ?? 'all'] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (slug: string | undefined) =>
    [...productKeys.details(), slug ?? 'unknown'] as const,
  seller: (sellerId: string | undefined) =>
    [...productKeys.all, 'seller', sellerId ?? 'unknown'] as const
}

export const useProductsQuery = () =>
  useQuery({
    queryKey: productKeys.list(),
    queryFn: () => getProductsApi()
  })

export const useSellerProductsQuery = (sellerId?: string) =>
  useQuery({
    queryKey: productKeys.seller(sellerId),
    queryFn: () => getSellerProductsApi(String(sellerId)),
    enabled: !!sellerId
  })

export const useProductsWithFiltersQuery = (searchPath = '') =>
  useQuery({
    queryKey: productKeys.list(searchPath),
    queryFn: () => getProductsWithFiltersApi(searchPath)
  })

export const useProductDetailsQuery = (slug?: string, enabled = true) =>
  useQuery({
    queryKey: productKeys.detail(slug),
    queryFn: () => getProductDetailsApi(String(slug)),
    enabled: !!slug && enabled
  })

export const useCreateProductMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    }
  })
}
