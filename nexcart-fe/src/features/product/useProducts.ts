'use client'

import { useQuery } from '@tanstack/react-query'
import { useApiClient } from '@/lib/api-client'
import type { Brand } from '@/types/entities/brand'
import type { Category } from '@/types/entities/category'
import type { Product, ProductListItem } from '@/types/entities/product'

const CATALOG_PREFIX = '/catalog'

export type GetProductsWithFiltersResponse = {
  products: ProductListItem[]
  categories: Category[]
  brands: Brand[]
  meta: { total: number; page: number; limit: number }
}

export type GetProductsResponse = {
  data: ProductListItem[]
  meta: { total: number; page: number; limit: number }
}

/**
 * Hook to fetch all products
 */
export function useProducts() {
  const api = useApiClient()

  return useQuery({
    queryKey: ['products'],
    queryFn: () => api.get<GetProductsResponse>(`${CATALOG_PREFIX}/products`)
  })
}

/**
 * Hook to fetch products with filters
 */
export function useProductsWithFilters(filters?: {
  category?: string
  brand?: string
  search?: string
  page?: number
  limit?: number
}) {
  const api = useApiClient()

  const params: Record<string, string> = {}
  if (filters?.category) params.category = filters.category
  if (filters?.brand) params.brand = filters.brand
  if (filters?.search) params.search = filters.search
  if (filters?.page) params.page = String(filters.page)
  if (filters?.limit) params.limit = String(filters.limit)

  return useQuery({
    queryKey: ['products', 'filtered', filters],
    queryFn: () =>
      api.get<GetProductsWithFiltersResponse>(
        `${CATALOG_PREFIX}/products/filter`,
        {
          params
        }
      )
  })
}

/**
 * Hook to fetch a single product by slug
 */
export function useProductDetails(slug: string | undefined) {
  const api = useApiClient()

  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.get<Product>(`${CATALOG_PREFIX}/products/${slug}`),
    enabled: !!slug
  })
}

/**
 * Hook to fetch seller products
 */
export function useSellerProducts(sellerId: string | undefined) {
  const api = useApiClient()

  return useQuery({
    queryKey: ['products', 'seller', sellerId],
    queryFn: () =>
      api.get<GetProductsResponse>(
        `${CATALOG_PREFIX}/products/seller/${sellerId}`
      ),
    enabled: !!sellerId
  })
}
