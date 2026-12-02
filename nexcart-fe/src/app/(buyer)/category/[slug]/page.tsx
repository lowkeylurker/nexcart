import { dehydrate } from '@tanstack/react-query'
import type { Metadata } from 'next'

import { getCategoriesBySlugApi } from '@/features/category/category.service'
import { getProductsWithFiltersApi } from '@/features/product/product.service'
import { categoryKeys } from '@/features/category/queries'
import { productKeys } from '@/features/product/queries'
import { HttpError } from '@/lib/http'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'
import { DEFAULT_PAGE } from '@/utils/constants'

import CategoryDetailClient from './category-detail-client'

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params

  try {
    const category = await getCategoriesBySlugApi(slug)
    return { title: category.name }
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      return { title: 'Không tìm thấy danh mục' }
    }
    throw error
  }
}

export default async function CategoryDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const awaitParams = await params
  const awaitSearchparams = await searchParams
  const slug = awaitParams.slug
  const requestedPage = Number(awaitSearchparams.page)
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : DEFAULT_PAGE
  const queryClient = createQueryClient()
  const category = await queryClient.fetchQuery({
    queryKey: categoryKeys.detail(slug),
    queryFn: () => getCategoriesBySlugApi(slug)
  })
  const isRacketCategory = slug === 'vot-cau-long'
  const query = new URLSearchParams({
    categoryId: String(category.id),
    page: String(page)
  })
  if (isRacketCategory) query.set('includeSpecifications', 'true')
  for (const name of ['brandId', 'minPrice', 'maxPrice', 'rating']) {
    const value = awaitSearchparams[name]
    if (
      typeof value === 'string' &&
      /^\d+$/.test(value) &&
      Number.isSafeInteger(Number(value)) &&
      (name !== 'brandId' || Number(value) <= 2147483647)
    ) {
      query.set(name, value)
    }
  }
  const productSearchPath = `?${query.toString()}`

  await queryClient.prefetchQuery({
    queryKey: productKeys.list(productSearchPath),
    queryFn: () => getProductsWithFiltersApi(productSearchPath)
  })

  return (
    <HydrateClient state={dehydrate(queryClient)}>
      <CategoryDetailClient
        slug={slug}
        page={page}
        searchPath={productSearchPath}
      />
    </HydrateClient>
  )
}
