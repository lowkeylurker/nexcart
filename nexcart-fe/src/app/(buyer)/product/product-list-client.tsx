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
    <div className='container mx-auto py-6'>
      <div className='relative flex h-full gap-6'>
        <div className='bg-section sticky top-36 left-0 h-full max-h-full w-[20%] rounded-lg px-6 py-4'>
          <div className='text-mainColor2-800 text-xl font-medium'>
            Bộ lọc sản phẩm
          </div>

          <div className='mt-4'>
            <ProductFilterForm categories={categories} brands={brands} />
          </div>
        </div>

        <div className='flex-1'>
          <div>
            <div className='mb-4 flex items-end justify-between'>
              <span className='text-mainColor2-800 text-xl font-medium'>
                {keyword
                  ? `Kết quả tìm kiếm cho "${keyword}"`
                  : 'Tất cả sản phẩm'}
              </span>
              <span>Trang {page}</span>
            </div>

            <div className='grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'>
              {!products?.length ? (
                <div
                  style={{
                    textAlign: 'center',
                    marginTop: '80px',
                    color: '#555',
                    width: '100%'
                  }}
                >
                  <h2>Không tìm thấy sản phẩm</h2>
                  <p>Hãy thử tìm kiếm với từ khóa khác.</p>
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
