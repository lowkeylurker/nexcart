'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'

import { getProductsWithFiltersApi } from '@/apis/product.api'

/**
 * Hook for Product List logic
 * Encapsulates data fetching and filtering
 */
export function useProductList(options?: {
  categorySlug?: string
  initialPage?: number
  limit?: number
}) {
  const searchParams = useSearchParams()

  // Extract filters from URL
  const filters = useMemo(() => {
    const keyword = searchParams.get('keyword') || undefined
    const category =
      options?.categorySlug || searchParams.get('category') || undefined
    const brand = searchParams.get('brand') || undefined
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const sort = searchParams.get('sort') || undefined
    const page = Number(searchParams.get('page')) || options?.initialPage || 1
    const limit = options?.limit || 12

    return {
      keyword,
      category,
      brand,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
      page,
      limit
    }
  }, [
    searchParams,
    options?.categorySlug,
    options?.initialPage,
    options?.limit
  ])

  // Build query string
  const queryString = useMemo(() => {
    const params = new URLSearchParams()

    if (filters.keyword) params.set('q[name]', filters.keyword)
    if (filters.category) params.set('q[category]', filters.category)
    if (filters.brand) params.set('q[brand]', filters.brand)
    if (filters.minPrice) params.set('q[minPrice]', String(filters.minPrice))
    if (filters.maxPrice) params.set('q[maxPrice]', String(filters.maxPrice))
    if (filters.sort) params.set('sort', filters.sort)
    params.set('page', String(filters.page))
    params.set('limit', String(filters.limit))

    const qs = params.toString()
    return qs ? `?${qs}` : ''
  }, [filters])

  // Fetch products
  const query = useQuery({
    queryKey: ['products', 'filtered', filters],
    queryFn: () => getProductsWithFiltersApi(queryString),
    staleTime: 1000 * 60 * 2 // 2 minutes
  })

  return {
    // Data
    products: query.data?.products || [],
    categories: query.data?.categories || [],
    brands: query.data?.brands || [],
    meta: query.data?.meta,
    // State
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isFetching: query.isFetching,
    // Filters
    filters,
    // Refetch
    refetch: query.refetch
  }
}
