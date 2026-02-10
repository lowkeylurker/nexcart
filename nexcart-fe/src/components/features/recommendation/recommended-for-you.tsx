'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import {
  getForYouRecommendationsApi,
  RecommendedProduct
} from '@/apis/recommendation.api'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { useViewHistory } from '@/hooks/useViewHistory'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

interface RecommendedForYouProps {
  className?: string
}

/**
 * Grid of personalized product recommendations
 * Based on user's browsing history (stored in localStorage)
 * Used on Home Page
 */
export function RecommendedForYou({ className }: RecommendedForYouProps) {
  const { getProductIds, isLoaded } = useViewHistory()
  const [products, setProducts] = useState<RecommendedProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecommendations = async () => {
      // Wait for localStorage to be loaded
      if (!isLoaded) return

      try {
        setIsLoading(true)
        setError(null)
        const recentIds = getProductIds()
        const response = await getForYouRecommendationsApi(recentIds, 8)
        setProducts(response.data || [])
      } catch (err) {
        setError('Không thể tải gợi ý sản phẩm')
        console.error('Failed to fetch recommendations:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecommendations()
  }, [isLoaded, getProductIds])

  // Don't render if no products or error
  if (!isLoading && (products.length === 0 || error)) {
    return null
  }

  return (
    <Card className={cn('border-border/40 shadow-sm', className)}>
      <CardContent className='p-6'>
        <div className='mb-2 flex items-center gap-2'>
          <div className='h-6 w-1.5 rounded-sm bg-gradient-to-r from-pink-500 to-violet-500'></div>
          <span className='text-muted-foreground text-sm font-medium'>
            Dành riêng cho bạn
          </span>
        </div>

        <div className='mb-4'>
          <h2 className='text-2xl font-semibold tracking-tight'>
            Gợi ý cho bạn
          </h2>
          <p className='text-muted-foreground text-sm'>
            Dựa trên lịch sử xem sản phẩm của bạn
          </p>
        </div>

        <Separator className='mb-6' />

        <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4'>
          {isLoading
            ? // Loading skeletons
              Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className='space-y-2'>
                  <Skeleton className='aspect-square w-full rounded-lg' />
                  <Skeleton className='h-4 w-3/4' />
                  <Skeleton className='h-4 w-1/2' />
                </div>
              ))
            : // Product cards
              products.map((product) => (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  className='group'
                >
                  <div className='bg-muted/50 relative aspect-square overflow-hidden rounded-lg'>
                    <Image
                      src={product.thumbnailUrl || DEFAULT_IMAGE_URL}
                      alt={product.name}
                      fill
                      className='object-cover transition-transform duration-300 group-hover:scale-105'
                      sizes='(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw'
                    />
                  </div>

                  <h3 className='group-hover:text-primary mt-2 line-clamp-2 text-sm font-medium'>
                    {product.name}
                  </h3>

                  <div className='mt-1 flex flex-wrap items-center gap-1'>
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
