import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * Seller Dashboard Loading Skeleton
 */
export default function SellerDashboardLoading() {
  return (
    <div className='px-6 py-4'>
      {/* Header */}
      <div className='mb-4 flex items-end justify-between'>
        <div className='space-y-2'>
          <Skeleton className='h-7 w-32' />
          <Skeleton className='h-4 w-64' />
        </div>
        <Skeleton className='h-10 w-40' />
      </div>

      {/* Stats Grid */}
      <div className='mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4'>
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className='col-span-1'>
            <CardContent className='p-6'>
              <div className='mb-3 flex items-center gap-3'>
                <Skeleton className='h-6 w-6' />
                <Skeleton className='h-4 w-24' />
              </div>
              <div className='flex items-center justify-between'>
                <div className='space-y-1'>
                  <Skeleton className='h-8 w-24' />
                  <Skeleton className='h-3 w-12' />
                </div>
                <div className='space-y-1 text-right'>
                  <Skeleton className='h-4 w-16' />
                  <Skeleton className='h-3 w-20' />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className='mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3'>
        {/* Line Chart */}
        <Card className='lg:col-span-2'>
          <CardContent className='p-6'>
            <Skeleton className='mb-4 h-6 w-40' />
            <Skeleton className='h-[300px] w-full' />
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardContent className='p-6'>
            <Skeleton className='mb-4 h-6 w-32' />
            <Skeleton className='mx-auto h-[250px] w-[250px] rounded-full' />
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {/* Best Sold Products */}
        <Card>
          <CardContent className='p-6'>
            <div className='mb-4 flex items-center justify-between'>
              <Skeleton className='h-6 w-40' />
              <Skeleton className='h-8 w-20' />
            </div>
            <div className='space-y-4'>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className='flex items-center gap-4'>
                  <Skeleton className='h-12 w-12 rounded' />
                  <div className='flex-1 space-y-1'>
                    <Skeleton className='h-4 w-full' />
                    <Skeleton className='h-3 w-20' />
                  </div>
                  <Skeleton className='h-4 w-16' />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Latest Orders */}
        <Card>
          <CardContent className='p-6'>
            <div className='mb-4 flex items-center justify-between'>
              <Skeleton className='h-6 w-32' />
              <Skeleton className='h-8 w-20' />
            </div>
            <div className='space-y-4'>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className='flex items-center gap-4'>
                  <Skeleton className='h-10 w-10 rounded-full' />
                  <div className='flex-1 space-y-1'>
                    <Skeleton className='h-4 w-32' />
                    <Skeleton className='h-3 w-24' />
                  </div>
                  <Skeleton className='h-6 w-20 rounded-full' />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
