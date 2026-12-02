'use client'

import { useMemo } from 'react'

import { ProductCard } from '@/components/features/product'
import { CatalogFilterPanel } from '@/components/features/product/catalog-filter-panel'
import { Container } from '@/components/ui/container'
import PaginationComponent from '@/components/shared/pagination'
import { useProductsWithFiltersQuery } from '@/features/product/queries'
import { DEFAULT_PAGE } from '@/utils/constants'

import ProductFilterForm from './filter-form'

type SearchParams = {
  page?: string
  keyword?: string
  rating?: string
  minPrice?: string
  maxPrice?: string
  categoryId?: string
  brandId?: string
}

export default function ProductListClient({
  searchParams
}: {
  searchParams: SearchParams
}) {
  const page = Number(searchParams.page) || DEFAULT_PAGE
  const keyword = searchParams.keyword
  const rating = searchParams.rating
  const minPrice = searchParams.minPrice
  const maxPrice = searchParams.maxPrice
  const categoryId = searchParams.categoryId
  const brandId = searchParams.brandId

  const searchPath = useMemo(() => {
    const searchObject: Record<string, string> = {
      page: String(page)
    }

    if (keyword) searchObject.search = keyword
    if (rating) searchObject.rating = rating
    if (minPrice) searchObject.minPrice = minPrice
    if (maxPrice) searchObject.maxPrice = maxPrice
    if (categoryId) searchObject.categoryId = categoryId
    if (brandId) searchObject.brandId = brandId

    const queryString = new URLSearchParams(searchObject).toString()
    return queryString ? `?${queryString}` : ''
  }, [brandId, categoryId, keyword, maxPrice, minPrice, page, rating])

  const { data } = useProductsWithFiltersQuery(searchPath)

  const products = data?.products || []
  const totalProducts = data?.meta?.total || 0
  const categories = data?.categories || []
  const brands = data?.brands || []

  return (
    <Container className='space-y-5 py-6 sm:py-8'>
      <h1 className='font-display-sport text-4xl'>
        {keyword ? `Kết quả tìm kiếm: "${keyword}"` : 'Tất cả sản phẩm'}
      </h1>
      <div className='grid items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]'>
        <CatalogFilterPanel>
          <ProductFilterForm
            key={searchPath}
            categories={categories}
            brands={brands}
          />
        </CatalogFilterPanel>
        <div className='min-w-0'>
          <div>
            <div className='grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4'>
              {!products?.length ? (
                <div className='text-muted-ink col-span-full py-16 text-center'>
                  <h2 className='font-display-sport text-ink mb-2 text-2xl'>
                    Không tìm thấy sản phẩm
                  </h2>
                  <p className='text-sm'>
                    Hãy thử tìm kiếm với từ khóa hoặc bộ lọc khác.
                  </p>
                </div>
              ) : (
                <>
                  {products.map((product) => (
                    <ProductCard
                      product={product}
                      loading={false}
                      key={product.id}
                    />
                  ))}
                </>
              )}
            </div>

            {data && totalProducts > data.meta.limit && (
              <div className='mt-6'>
                <PaginationComponent currentPage={page} totalPages={Math.ceil(totalProducts / data.meta.limit)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </Container>
  )
}
