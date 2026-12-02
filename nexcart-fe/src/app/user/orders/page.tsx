'use client'

import { CheckCheck, Loader, Package, Truck } from 'lucide-react'
import { useMemo } from 'react'

import { useOrdersQuery } from '@/features/order/queries'
import { OrderStatus } from '@/types/enums/order-status'

import UserHeader from '../_components/UserHeader'

import OrderTable from './OrderTable'

function UserOrder() {
  const { data: orders = [] } = useOrdersQuery()

  const summary = useMemo(() => {
    let pending = 0
    let shipping = 0
    let completed = 0

    for (const order of orders) {
      if (
        order.status === OrderStatus.PENDING ||
        order.status === OrderStatus.CONFIRMED
      ) {
        pending += 1
      } else if (order.status === OrderStatus.SHIPPING) {
        shipping += 1
      } else if (order.status === OrderStatus.SUCCESS) {
        completed += 1
      }
    }

    return {
      total: orders.length,
      pending,
      shipping,
      completed
    }
  }, [orders])

  return (
    <div className='px-4'>
      <div className='bg-background relative rounded-panel'>
        <div className='min-w-0 w-full px-2 pb-6'>
          <UserHeader />

          <div className='mb-6'>
            <div className='text-mainColor1-800 text-3xl font-semibold'>
              Đơn hàng
            </div>
            <p className='text-sm text-muted-ink'>
              Theo dõi lịch sử đặt hàng COD và trạng thái giao hàng của bạn.
            </p>
          </div>

          <div className='my-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='bg-section w-full rounded-lg border py-3'>
              <div className='text-md text-mainColor1-600 flex items-center justify-between rounded-lg px-4 py-1 font-medium'>
                <span>Tổng số đơn hàng</span>
                <div className='bg-paper-2 rounded-control p-2'>
                  <Package />
                </div>
              </div>
              <div className='px-4 pt-2'>
                <span className='font-mono-spec text-2xl leading-none font-bold'>
                  {summary.total}
                </span>
              </div>
            </div>

            <div className='bg-section w-full rounded-lg border py-3'>
              <div className='text-md text-mainColor2-800/90 flex items-center justify-between rounded-lg px-4 py-1 font-medium'>
                <span>Đơn đang xử lý</span>
                <div className='bg-pending/10 text-pending rounded-control p-2'>
                  <Loader />
                </div>
              </div>
              <div className='px-4 pt-2'>
                <span className='font-mono-spec text-2xl leading-none font-bold'>
                  {summary.pending}
                </span>
              </div>
            </div>

            <div className='bg-section w-full rounded-lg border py-3'>
              <div className='text-md flex items-center justify-between rounded-lg px-4 py-1 font-medium text-delivering'>
                <span>Đơn đang vận chuyển</span>
                <div className='bg-delivering/10 text-delivering rounded-control p-2'>
                  <Truck />
                </div>
              </div>
              <div className='px-4 pt-2'>
                <span className='font-mono-spec text-2xl leading-none font-bold'>
                  {summary.shipping}
                </span>
              </div>
            </div>

            <div className='bg-section w-full rounded-lg border py-3'>
              <div className='text-md flex items-center justify-between rounded-lg px-4 py-1 font-medium text-delivered'>
                <span>Đơn đã giao</span>
                <div className='bg-delivered/10 text-delivered rounded-control p-2'>
                  <CheckCheck />
                </div>
              </div>
              <div className='px-4 pt-2'>
                <span className='font-mono-spec text-2xl leading-none font-bold'>
                  {summary.completed}
                </span>
              </div>
            </div>
          </div>

          <OrderTable />
        </div>
      </div>
    </div>
  )
}

export default UserOrder
