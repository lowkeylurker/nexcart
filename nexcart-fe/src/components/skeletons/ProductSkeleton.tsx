import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * ProductSkeleton Component
 * Loading skeleton for product cards in grids
 */
export function ProductCardSkeleton() {
  return (
    <Card className='border-border/40 overflow-hidden shadow-sm'>
      <CardContent className='p-0'>
        {/* Image */}
        <Skeleton className='aspect-square w-full' />

        {/* Content */}
        <div className='space-y-3 p-4'>
          {/* Title */}
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-3/4' />

          {/* Price */}
          <div className='flex items-center gap-2'>
            <Skeleton className='h-5 w-24' />
            <Skeleton className='h-4 w-16' />
          </div>

          {/* Rating & Sold */}
          <div className='flex items-center justify-between'>
            <Skeleton className='h-3 w-16' />
            <Skeleton className='h-3 w-20' />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * ProductGridSkeleton Component
 * Grid of product card skeletons
 */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  )
}

/**
 * ProductDetailSkeleton Component
 * Loading skeleton for product detail page
 */
export function ProductDetailSkeleton() {
  return (
    <div className='space-y-8'>
      {/* Breadcrumb */}
      <div className='flex items-center gap-2'>
        <Skeleton className='h-4 w-16' />
        <Skeleton className='h-4 w-4' />
        <Skeleton className='h-4 w-20' />
        <Skeleton className='h-4 w-4' />
        <Skeleton className='h-4 w-32' />
      </div>

      <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
        {/* Left Column - Gallery */}
        <div className='lg:col-span-1'>
          <Card className='border-border/40 shadow-sm'>
            <CardContent className='p-4'>
              <Skeleton className='aspect-square w-full rounded-lg' />
              <div className='mt-4 flex gap-2'>
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className='h-16 w-16 rounded-lg' />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Product Info */}
        <div className='space-y-6 lg:col-span-2'>
          {/* Basic Info Card */}
          <Card className='border-border/40 shadow-sm'>
            <CardContent className='space-y-4 p-6'>
              <Skeleton className='h-6 w-20' />
              <Skeleton className='h-8 w-full' />
              <Skeleton className='h-8 w-3/4' />

              {/* Rating */}
              <div className='flex items-center gap-3'>
                <Skeleton className='h-4 w-8' />
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-4 w-20' />
              </div>

              {/* Price */}
              <Skeleton className='h-10 w-40' />

              {/* Variants */}
              <div className='space-y-2'>
                <Skeleton className='h-4 w-16' />
                <div className='flex gap-2'>
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className='h-10 w-20 rounded-md' />
                  ))}
                </div>
              </div>

              {/* Quantity & Buttons */}
              <div className='flex items-center gap-4'>
                <Skeleton className='h-10 w-32' />
                <Skeleton className='h-10 flex-1' />
                <Skeleton className='h-10 w-10' />
              </div>
            </CardContent>
          </Card>

          {/* Seller Info Card */}
          <Card className='border-border/40 shadow-sm'>
            <CardContent className='flex items-center gap-4 p-6'>
              <Skeleton className='h-16 w-16 rounded-full' />
              <div className='space-y-2'>
                <Skeleton className='h-5 w-32' />
                <div className='flex gap-2'>
                  <Skeleton className='h-8 w-24' />
                  <Skeleton className='h-8 w-24' />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Description Section */}
      <Card className='border-border/40 shadow-sm'>
        <CardContent className='space-y-4 p-6'>
          <Skeleton className='h-6 w-32' />
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-3/4' />
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductDetailSkeleton
