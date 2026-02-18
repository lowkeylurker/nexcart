import { dehydrate } from '@tanstack/react-query'

import { getCategoriesBySlugApi } from '@/features/category/category.service'
import { getProductsWithFiltersApi } from '@/features/product/product.service'
import { categoryKeys } from '@/features/category/queries'
import { productKeys } from '@/features/product/queries'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'
import { DEFAULT_PAGE } from '@/utils/constants'

import CategoryDetailClient from './category-detail-client'

export default async function CategoryDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const awaitParams = await params
  const awaitSearchparams = await searchParams
  const slug = awaitParams.slug
  const page = Number(awaitSearchparams.page) || DEFAULT_PAGE
  const queryClient = createQueryClient()
  const category = await queryClient.fetchQuery({
    queryKey: categoryKeys.detail(slug),
    queryFn: () => getCategoriesBySlugApi(slug)
  })
  const productSearchPath = `?q[category_id]=${category.id}&page=${page}`

  await queryClient.prefetchQuery({
    queryKey: productKeys.list(productSearchPath),
    queryFn: () => getProductsWithFiltersApi(productSearchPath)
  })

  return (
    <HydrateClient state={dehydrate(queryClient)}>
      <CategoryDetailClient slug={slug} page={page} />
    </HydrateClient>
  )
}
