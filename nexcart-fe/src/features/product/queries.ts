import { useQuery } from '@tanstack/react-query'

import {
  getProductDetailsApi,
  getProductsApi,
  getProductsWithFiltersApi
} from './product.service'

export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params?: string) => [...productKeys.lists(), params ?? 'all'] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (slug: string | undefined) =>
    [...productKeys.details(), slug ?? 'unknown'] as const
}

export const useProductsQuery = () =>
  useQuery({
    queryKey: productKeys.list(),
    queryFn: () => getProductsApi()
  })

export const useProductsWithFiltersQuery = (searchPath = '', enabled = true) =>
  useQuery({
    queryKey: productKeys.list(searchPath),
    queryFn: () => getProductsWithFiltersApi(searchPath),
    enabled
  })

export const useProductDetailsQuery = (slug?: string, enabled = true) =>
  useQuery({
    queryKey: productKeys.detail(slug),
    queryFn: () => getProductDetailsApi(String(slug)),
    enabled: !!slug && enabled
  })
