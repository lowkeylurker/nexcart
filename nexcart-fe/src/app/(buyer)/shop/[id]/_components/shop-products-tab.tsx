'use client'

import { Search } from 'lucide-react'
import { useState, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { getShopProductsApi } from '@/features/shop/shop.service'
import { ProductCard } from '@/components/features/product'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { shopKeys } from '@/features/shop/queries'
import { ProductListItem } from '@/types/entities/product'

type SortOption =
  | 'popular'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'best_selling'

interface ShopProductsTabProps {
  sellerId: string
  initialProducts?: ProductListItem[]
  initialTotal?: number
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular', label: 'Phổ biến' },
  { value: 'best_selling', label: 'Bán chạy' },
  { value: 'newest', label: 'Hàng mới' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' }
]

const PRODUCTS_PER_PAGE = 24

export function ShopProductsTab({
  sellerId,
  initialProducts,
  initialTotal
}: ShopProductsTabProps) {
  const queryClient = useQueryClient()
  const [products, setProducts] = useState<ProductListItem[]>(
    initialProducts || []
  )
  const [total, setTotal] = useState(initialTotal || 0)
  const [loading, setLoading] = useState(!initialProducts)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('popular')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch products
  const fetchProducts = useCallback(
    async (pageNum: number, append = false) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }

      try {
        const response = await queryClient.fetchQuery({
          queryKey: shopKeys.products(sellerId, {
            page: pageNum,
            limit: PRODUCTS_PER_PAGE,
            sort: sortBy,
            search: debouncedSearch || undefined
          }),
          queryFn: () =>
            getShopProductsApi(sellerId, {
              page: pageNum,
              limit: PRODUCTS_PER_PAGE,
              sort: sortBy,
              search: debouncedSearch || undefined
            })
        })

        if (response) {
          if (append) {
            setProducts((prev) => [...prev, ...response.products])
          } else {
            setProducts(response.products)
          }
          setTotal(response.total)
          setHasMore(pageNum < response.totalPages)
        }
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [sellerId, sortBy, debouncedSearch]
  )

  // Initial load and when filters change
  useEffect(() => {
    setPage(1)
    fetchProducts(1)
  }, [fetchProducts])

  // Load more
  const handleLoadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchProducts(nextPage, true)
  }

  // Handle sort change
  const handleSortChange = (value: string) => {
    setSortBy(value as SortOption)
  }

  return (
    <div className='space-y-4'>
      {/* Header with title and search */}
      <div className='bg-section rounded-xl p-4'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h2 className='text-xl font-semibold'>
              Tất cả sản phẩm
              <span className='text-muted-foreground ml-2 text-base font-normal'>
                ({total.toLocaleString()} sản phẩm)
              </span>
            </h2>
          </div>

          <div className='relative w-full sm:w-80'>
            <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
            <Input
              type='text'
              placeholder='Tìm sản phẩm tại shop...'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className='pl-9'
            />
          </div>
        </div>

        {/* Sort tabs */}
        <Tabs value={sortBy} onValueChange={handleSortChange} className='mt-4'>
          <TabsList className='h-fit space-x-2 bg-transparent'>
            {SORT_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className='data-[state=active]:border-b-mainColor1-600! data-[state=active]:text-mainColor1-600! block h-fit rounded-none bg-transparent! py-3 text-sm shadow-none! data-[state=active]:border-b-2! data-[state=active]:border-transparent dark:bg-transparent! dark:data-[state=active]:border-transparent'
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Products Grid */}
      <div className='min-h-[400px]'>
        {loading ? (
          <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'>
            {Array.from({ length: 12 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className='bg-section flex h-64 flex-col items-center justify-center rounded-xl'>
            <p className='text-muted-foreground text-lg'>
              {debouncedSearch
                ? 'Không tìm thấy sản phẩm phù hợp'
                : 'Shop chưa có sản phẩm nào'}
            </p>
            {debouncedSearch && (
              <Button
                variant='outline'
                className='mt-4'
                onClick={() => setSearchQuery('')}
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'>
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  loading={false}
                />
              ))}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className='mt-6 flex justify-center'>
                <Button
                  variant='outline'
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className='min-w-[200px]'
                >
                  {loadingMore ? 'Đang tải...' : 'Xem thêm sản phẩm'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function ProductCardSkeleton() {
  return (
    <div className='bg-section overflow-hidden rounded-lg'>
      <Skeleton className='aspect-square w-full' />
      <div className='space-y-2 p-3'>
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-3/4' />
        <Skeleton className='h-5 w-1/2' />
      </div>
    </div>
  )
}
