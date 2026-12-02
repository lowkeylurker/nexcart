/* eslint-disable @typescript-eslint/no-explicit-any */
import { dehydrate } from '@tanstack/react-query'
import type { Metadata } from 'next'

import { getProductsWithFiltersApi } from '@/features/product/product.service'
import { productKeys } from '@/features/product/queries'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'

import ProductListClient from './product-list-client'

export const metadata: Metadata = {
  title: 'Tất cả sản phẩm'
}

export default async function ProductList({ searchParams }: any) {
  const params = await searchParams

  const queryClient = createQueryClient()

  const searchObject: Record<string, string> = {
    page: String(Number(params.page) || 1)
  }

  if (params.keyword) searchObject.search = params.keyword
  if (params.search) searchObject.search = params.search
  if (params.rating) searchObject.rating = params.rating
  if (params.minPrice) searchObject.minPrice = params.minPrice
  if (params.maxPrice) searchObject.maxPrice = params.maxPrice
  if (params.categoryId) searchObject.categoryId = params.categoryId
  if (params.brandId) searchObject.brandId = params.brandId

  const queryString = `?${new URLSearchParams(searchObject).toString()}`

  await queryClient.prefetchQuery({
    queryKey: productKeys.list(queryString),
    queryFn: () => getProductsWithFiltersApi(queryString)
  })

  return (
    <HydrateClient state={dehydrate(queryClient)}>
      <ProductListClient searchParams={params} />
    </HydrateClient>
  )
}
