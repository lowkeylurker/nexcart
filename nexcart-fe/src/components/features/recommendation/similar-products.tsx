'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import {
  getSimilarProductsApi,
  RecommendedProduct
} from '@/apis/recommendation.api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

interface SimilarProductsProps {
  currentProductId: number
  className?: string
}

/**
 * Horizontal scrollable carousel of similar products
 * Used on Product Detail Page
 */
export function SimilarProducts({
  currentProductId,
  className
}: SimilarProductsProps) {
  const [products, setProducts] = useState<RecommendedProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scrollPosition, setScrollPosition] = useState(0)

  useEffect(() => {
    const fetchSimilarProducts = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const response = await getSimilarProductsApi(currentProductId, 10)
        setProducts(response.data || [])
      } catch (err) {
        setError('Không thể tải sản phẩm tương tự')
        console.error('Failed to fetch similar products:', err)
      } finally {
        setIsLoading(false)
      }
    }

    if (currentProductId) {
      fetchSimilarProducts()
    }
  }, [currentProductId])

  const scroll = (direction: 'left' | 'right') => {
    const container = document.getElementById('similar-products-scroll')
    if (container) {
      const scrollAmount = 300
      const newPosition =
        direction === 'left'
          ? scrollPosition - scrollAmount
          : scrollPosition + scrollAmount

      container.scrollTo({
        left: newPosition,
        behavior: 'smooth'
      })
      setScrollPosition(newPosition)
    }
  }

  // Don't render if no products or error
  if (!isLoading && (products.length === 0 || error)) {
    return null
  }

  return (
    <Card className={cn('border-border/40 shadow-sm', className)}>
      <CardContent className='p-6'>
        <div className='mb-2 flex items-center gap-2'>
          <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
          <span className='text-muted-foreground text-sm font-medium'>
            Gợi ý
          </span>
        </div>

        <div className='mb-4 flex items-center justify-between'>
          <h2 className='text-xl font-semibold tracking-tight'>
            Sản phẩm tương tự
          </h2>

          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='icon'
              className='h-8 w-8'
              onClick={() => scroll('left')}
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <Button
              variant='outline'
              size='icon'
              className='h-8 w-8'
              onClick={() => scroll('right')}
            >
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>
        </div>

        <div
          id='similar-products-scroll'
          className='scrollbar-hide flex gap-4 overflow-x-auto pb-2'
          onScroll={(e) => setScrollPosition(e.currentTarget.scrollLeft)}
        >
          {isLoading
            ? // Loading skeletons
              Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className='w-[200px] flex-shrink-0'>
                  <Skeleton className='aspect-square w-full rounded-lg' />
                  <Skeleton className='mt-2 h-4 w-3/4' />
                  <Skeleton className='mt-1 h-4 w-1/2' />
                </div>
              ))
            : // Product cards
              products.map((product) => (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  className='group w-[200px] flex-shrink-0'
                >
                  <div className='bg-muted/50 relative aspect-square overflow-hidden rounded-lg'>
                    <Image
                      src={product.thumbnailUrl || DEFAULT_IMAGE_URL}
                      alt={product.name}
                      fill
                      className='object-cover transition-transform duration-300 group-hover:scale-105'
                      sizes='200px'
                    />
                  </div>

                  <h3 className='group-hover:text-primary mt-2 line-clamp-2 text-sm font-medium'>
                    {product.name}
                  </h3>

                  <div className='mt-1 flex items-center gap-2'>
                    <span className='text-destructive text-sm font-semibold'>
                      {product.minPrice?.toLocaleString('vi-VN')}đ
                    </span>
                    {product.minPrice !== product.maxPrice &&
                      product.maxPrice && (
                        <span className='text-muted-foreground text-xs'>
                          - {product.maxPrice.toLocaleString('vi-VN')}đ
                        </span>
                      )}
                  </div>

                  {product.avgRating && (
                    <div className='text-muted-foreground mt-1 flex items-center gap-1 text-xs'>
                      <span className='text-yellow-500'>★</span>
                      <span>{product.avgRating.toFixed(1)}</span>
                      {product.totalReviews && (
                        <span>({product.totalReviews})</span>
                      )}
                    </div>
                  )}
                </Link>
              ))}
        </div>
      </CardContent>
    </Card>
  )
}
