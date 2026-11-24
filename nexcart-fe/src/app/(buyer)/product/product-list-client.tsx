'use client'

import { useMemo } from 'react'

import { ProductCard } from '@/components/features/product'
import PaginationComponent from '@/components/shared/pagination'
import { useProductsWithFiltersQuery } from '@/features/product/queries'
import { DEFAULT_ITEMS_PER_PAGE, DEFAULT_PAGE } from '@/utils/constants'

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
    const searchObject: {
      page?: number
      'q[name]'?: string
      'q[rating]'?: string
      'q[minPrice]'?: string
      'q[maxPrice]'?: string
      'q[categoryId]'?: string
      'q[brandId]'?: string
    } = {
      page: page
    }

    if (keyword) searchObject['q[name]'] = keyword
    if (rating) searchObject['q[rating]'] = rating

    if (minPrice && maxPrice) {
      searchObject['q[minPrice]'] = minPrice
      searchObject['q[maxPrice]'] = maxPrice
    }
    if (categoryId) searchObject['q[categoryId]'] = categoryId

    if (brandId) searchObject['q[brandId]'] = brandId

    const queryString = Object.entries(searchObject)
      .map(([key, value]) => `${key}=${value}`)
      .join('&')

    return queryString ? `?${queryString}` : ''
  }, [brandId, categoryId, keyword, maxPrice, minPrice, page, rating])

  const { data } = useProductsWithFiltersQuery(searchPath)

  const products = data?.products || []
  const totalProducts = data?.meta?.total || 0
  const categories = data?.categories || []
  const brands = data?.brands || []

  return (
    <div className='container mx-auto py-8'>
      <div className='relative flex h-full flex-col gap-6 lg:flex-row'>
        <aside className='border-rule bg-paper-2 h-full w-full rounded-[4px] border px-5 py-4 lg:sticky lg:top-28 lg:w-[240px] lg:shrink-0'>
          <h2 className='font-display-sport text-ink border-ink border-b-2 pb-2 text-xl'>
            Bộ lọc sản phẩm
          </h2>

          <div className='mt-4'>
            <ProductFilterForm categories={categories} brands={brands} />
          </div>
        </aside>

        <div className='flex-1'>
          <div>
            <div className='border-ink mb-5 flex items-end justify-between border-b-2 pb-3'>
              <h1 className='font-display-sport text-ink text-3xl'>
                {keyword
                  ? `Kết quả tìm kiếm: "${keyword}"`
                  : 'Tất cả sản phẩm'}
              </h1>
              <span className='font-mono-spec text-muted-ink text-xs'>
                Trang {page}
              </span>
            </div>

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
                  {products.map((product, index) => (
                    <ProductCard
                      product={product}
                      loading={false}
                      key={index}
                    />
                  ))}
                </>
              )}
            </div>

            <div className='my-6 flex flex-row-reverse'>
              <PaginationComponent
                currentPage={Number(page || DEFAULT_PAGE)}
                totalPages={Math.ceil(totalProducts / DEFAULT_ITEMS_PER_PAGE)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
