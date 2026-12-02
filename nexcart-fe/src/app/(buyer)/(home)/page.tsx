import { dehydrate } from '@tanstack/react-query'
import type { Metadata } from 'next'

import { getCategoriesApi } from '@/features/category/category.service'
import { getProductsApi } from '@/features/product/product.service'
import { categoryKeys } from '@/features/category/queries'
import { productKeys } from '@/features/product/queries'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'

import HomeClient from './home-client'

export const metadata: Metadata = {
  title: 'Cửa hàng dụng cụ cầu lông chính hãng'
}

export const dynamic = 'force-dynamic'
export default async function HomePage() {
  const queryClient = createQueryClient()

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: productKeys.list(),
      queryFn: () => getProductsApi()
    }),
    queryClient.prefetchQuery({
      queryKey: categoryKeys.list(),
      queryFn: () => getCategoriesApi()
    })
  ])

  return (
    <HydrateClient state={dehydrate(queryClient)}>
      <HomeClient />
    </HydrateClient>
  )
}
