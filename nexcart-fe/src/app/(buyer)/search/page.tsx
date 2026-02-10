'use client'

import { useQuery } from '@tanstack/react-query'
import { PackageSearch } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

import { getProductsWithFiltersApi } from '@/apis/product.api'
import { ProductCard } from '@/components/features/product'
import { FilterSidebar } from '@/components/features/search/filter-sidebar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'best_selling'

function SearchContent() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  const sort = (searchParams.get('sort') as SortOption) || 'newest'

  // Build search path from params
  const buildSearchPath = () => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)

    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const categories = searchParams.get('categories')
    const brands = searchParams.get('brands')
    const rating = searchParams.get('rating')

    if (minPrice) params.set('minPrice', minPrice)
    if (maxPrice) params.set('maxPrice', maxPrice)
    if (categories) params.set('categories', categories)
    if (brands) params.set('brands', brands)
    if (rating) params.set('rating', rating)
    if (sort) params.set('sort', sort)

    return params.toString() ? `?${params.toString()}` : ''
  }

  const { data, isLoading } = useQuery({
    queryKey: ['search-products', searchParams.toString()],
    queryFn: () => getProductsWithFiltersApi(buildSearchPath())
  })

  const products = data?.products || []
  const categories = data?.categories || []
  const brands = data?.brands || []

  // Sort products client-side (if API doesn't support sorting)
  const sortedProducts = [...products].sort((a, b) => {
    switch (sort) {
      case 'price_asc':
        return (
          (a.product_variants[0]?.price || 0) -
          (b.product_variants[0]?.price || 0)
        )
      case 'price_desc':
        return (
          (b.product_variants[0]?.price || 0) -
          (a.product_variants[0]?.price || 0)
        )
      case 'best_selling':
        return (b.sold || 0) - (a.sold || 0)
      case 'newest':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    }
  })

  const handleSortChange = (value: SortOption) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', value)
    window.history.pushState(null, '', `/search?${params.toString()}`)
    window.location.reload()
  }

  return (
    <div className='dark:bg-background bg-muted/30'>
      <Container className='py-12'>
        {/* Page Header */}
        <div className='mb-8'>
          <h1 className='text-foreground text-3xl font-bold tracking-tight'>
            {query ? `Kết quả tìm kiếm cho "${query}"` : 'Tất cả sản phẩm'}
          </h1>
          <p className='text-muted-foreground mt-2'>
            {isLoading
              ? 'Đang tìm kiếm...'
              : `Tìm thấy ${sortedProducts.length} sản phẩm`}
          </p>
        </div>

        <div className='flex gap-8'>
          {/* Filter Sidebar */}
          <FilterSidebar categories={categories} brands={brands} />

          {/* Main Content */}
          <div className='flex-1'>
            {/* Sort Dropdown */}
            <div className='mb-6 flex items-center justify-between'>
              <span className='text-muted-foreground text-sm'>
                Sắp xếp theo:
              </span>
              <Select value={sort} onValueChange={handleSortChange}>
                <SelectTrigger className='w-48'>
                  <SelectValue placeholder='Sắp xếp' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='newest'>Mới nhất</SelectItem>
                  <SelectItem value='price_asc'>Giá: Thấp đến Cao</SelectItem>
                  <SelectItem value='price_desc'>Giá: Cao đến Thấp</SelectItem>
                  <SelectItem value='best_selling'>Bán chạy nhất</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className='overflow-hidden'>
                    <Skeleton className='aspect-square w-full' />
                    <CardContent className='p-4'>
                      <Skeleton className='mb-2 h-4 w-3/4' />
                      <Skeleton className='h-6 w-1/2' />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!isLoading && sortedProducts.length === 0 && (
              <Card className='border-border/40 shadow-sm'>
                <CardContent className='flex flex-col items-center justify-center py-16'>
                  <div className='bg-muted mb-4 rounded-full p-6'>
                    <PackageSearch className='text-muted-foreground h-12 w-12' />
                  </div>
                  <h3 className='mb-2 text-xl font-semibold'>
                    Không tìm thấy sản phẩm
                  </h3>
                  <p className='text-muted-foreground mb-6 text-center'>
                    Chúng tôi không tìm thấy sản phẩm phù hợp với bộ lọc của
                    bạn.
                    <br />
                    Hãy thử điều chỉnh bộ lọc hoặc tìm kiếm với từ khóa khác.
                  </p>
                  <Link href='/'>
                    <Button>Quay về trang chủ</Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {/* Products Grid */}
            {!isLoading && sortedProducts.length > 0 && (
              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
                {sortedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    loading={false}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </Container>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <Container className='py-12'>
          <Skeleton className='mb-8 h-10 w-64' />
          <div className='flex gap-8'>
            <Skeleton className='h-96 w-64' />
            <div className='flex-1'>
              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className='aspect-square w-full' />
                ))}
              </div>
            </div>
          </div>
        </Container>
      }
    >
      <SearchContent />
    </Suspense>
  )
}
