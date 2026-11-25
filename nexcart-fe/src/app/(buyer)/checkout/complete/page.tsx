'use client'

import { CheckCircle2, PackageCheck, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import { Separator } from '@/components/ui/separator'
import { useOrder } from '@/contexts/order-context'
import { useOrderByNumberQuery } from '@/features/order/queries'

function CheckoutCompleteContent() {
  const searchParams = useSearchParams()
  const orderNumberParam = searchParams.get('order') || undefined
  const { completedOrder } = useOrder()

  const needsFetch =
    !!orderNumberParam &&
    completedOrder?.orderCode !== orderNumberParam &&
    completedOrder?.orderNumber !== orderNumberParam

  const { data: fetchedOrder, isLoading } = useOrderByNumberQuery(
    needsFetch ? orderNumberParam : undefined
  )

  const order = completedOrder || fetchedOrder

  const lineItems = order?.items || order?.orderItems || []
  const orderCode = order?.orderCode || order?.orderNumber || orderNumberParam
  const totalAmount = order?.finalPrice ?? order?.totalAmount ?? 0

  return (
    <div className='bg-paper text-ink'>
      <Container className='py-12'>
        <div className='mx-auto max-w-3xl space-y-6'>
          <Card className='border-ink bg-paper-2 rounded-[4px] border-2'>
            <CardContent className='space-y-4 p-8 text-center'>
              <div className='bg-signal text-ink mx-auto flex h-14 w-14 items-center justify-center rounded-full'>
                <CheckCircle2 className='h-8 w-8' />
              </div>
              <h1 className='font-display-sport text-ink text-3xl'>
                Đặt hàng COD thành công!
              </h1>
              {orderCode && (
                <p className='font-mono-spec text-ink text-sm'>
                  Mã đơn hàng: <span className='font-semibold'>{orderCode}</span>
                </p>
              )}
              <p className='text-muted-ink mx-auto max-w-md text-sm'>
                Cảm ơn bạn đã tin chọn NexCart Badminton. Cửa hàng đang xử lý và
                sẽ giao đến địa chỉ bạn đã đăng ký.
              </p>

              <div className='flex flex-wrap justify-center gap-3 pt-2'>
                <Link href='/product'>
                  <Button variant='outline'>
                    <ShoppingBag className='mr-2 h-4 w-4' />
                    Tiếp tục mua sắm
                  </Button>
                </Link>
                <Link href='/user/orders'>
                  <Button className='font-display-sport'>
                    <PackageCheck className='mr-2 h-4 w-4' />
                    Xem đơn hàng của tôi
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {isLoading && (
            <Card className='border-rule bg-paper rounded-[4px] border'>
              <CardContent className='p-6 text-center text-sm'>
                Đang tải chi tiết đơn hàng...
              </CardContent>
            </Card>
          )}

          {order && (
            <Card className='border-rule bg-paper rounded-[4px] border'>
              <CardContent className='space-y-4 p-6'>
                <h2 className='font-display-sport border-ink border-b-2 pb-2 text-xl'>
                  Chi tiết đơn hàng
                </h2>

                <div className='space-y-2.5'>
                  {lineItems.map((item, idx) => {
                    const name =
                      item.productName ||
                      item.productVariant?.product?.name ||
                      item.sku ||
                      'Sản phẩm'
                    const unitPrice =
                      item.unitPrice ?? item.priceAtPurchase ?? 0
                    const subtotal = item.subtotal ?? unitPrice * item.quantity
                    return (
                      <div
                        key={String(item.id || idx)}
                        className='border-rule flex items-center justify-between gap-4 border-b pb-2.5 text-sm last:border-none last:pb-0'
                      >
                        <div>
                          <div className='font-medium'>{name}</div>
                          <div className='font-mono-spec text-muted-ink text-xs'>
                            SL: {item.quantity} ×{' '}
                            {unitPrice.toLocaleString('vi-VN')}đ
                          </div>
                        </div>
                        <span className='font-mono-spec font-medium'>
                          {subtotal.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    )
                  })}
                </div>

                <Separator className='bg-rule' />

                <div className='space-y-1.5 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Vận chuyển</span>
                    <span className='font-mono-spec'>
                      {order.shippingMethod || 'GHN'} ·{' '}
                      {(order.shippingFee ?? 0).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Thanh toán</span>
                    <span className='font-mono-spec font-medium'>COD</span>
                  </div>
                  {order.note && (
                    <div className='flex justify-between gap-4'>
                      <span className='text-muted-ink'>Ghi chú</span>
                      <span className='text-right'>{order.note}</span>
                    </div>
                  )}
                </div>

                <Separator className='bg-ink' />

                <div className='flex items-baseline justify-between'>
                  <span className='font-semibold'>Tổng thanh toán COD</span>
                  <span className='font-mono-spec text-2xl font-semibold'>
                    {totalAmount.toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </Container>
    </div>
  )
}

export default function CheckoutCompletePage() {
  return (
    <Suspense
      fallback={
        <div className='bg-paper text-ink py-12 text-center text-sm'>
          Đang tải thông tin đơn hàng...
        </div>
      }
    >
      <CheckoutCompleteContent />
    </Suspense>
  )
}
