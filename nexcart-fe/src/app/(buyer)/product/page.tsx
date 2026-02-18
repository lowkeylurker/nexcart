/* eslint-disable @typescript-eslint/no-explicit-any */
import { dehydrate } from '@tanstack/react-query'

import { getProductsWithFiltersApi } from '@/features/product/product.service'
import { productKeys } from '@/features/product/queries'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'

import ProductListClient from './product-list-client'

export default async function ProductList({ searchParams }: any) {
  const params = await searchParams

  const queryClient = createQueryClient()

  const searchObject: {
    page?: number
    'q[name]'?: string
    'q[rating]'?: string
    'q[minPrice]'?: string
    'q[maxPrice]'?: string
    'q[categoryId]'?: string
    'q[brandId]'?: string
  } = {
    page: Number(params.page) || 1
  }

  if (params.keyword) searchObject['q[name]'] = params.keyword
  if (params.rating) searchObject['q[rating]'] = params.rating
  if (params.minPrice && params.maxPrice) {
    searchObject['q[minPrice]'] = params.minPrice
    searchObject['q[maxPrice]'] = params.maxPrice
  }
  if (params.categoryId) searchObject['q[categoryId]'] = params.categoryId
  if (params.brandId) searchObject['q[brandId]'] = params.brandId

  const searchPath = Object.entries(searchObject)
    .map(([key, value]) => `${key}=${value}`)
    .join('&')
  const queryString = searchPath ? `?${searchPath}` : ''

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
