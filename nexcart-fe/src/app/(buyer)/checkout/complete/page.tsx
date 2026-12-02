'use client'

import { CheckCircle2, Package, PackageCheck, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import { Separator } from '@/components/ui/separator'
import { useOrder } from '@/contexts/order-context'
import { useOrderByNumberQuery } from '@/features/order/queries'
import { useAuth } from '@/providers/AuthProvider'

function CheckoutCompleteContent() {
  const searchParams = useSearchParams()
  const orderNumberParam = searchParams.get('order') || undefined
  const { checkoutAttempt } = useOrder()
  const { isLoaded, isSignedIn } = useAuth()
  const {
    data: fetchedOrder,
    isFetching,
    isError,
    isPending
  } = useOrderByNumberQuery(orderNumberParam)
  const loading =
    !isLoaded ||
    (isSignedIn && !!orderNumberParam && (isFetching || isPending) && !isError)
  const order = !loading && !isError ? fetchedOrder : undefined
  const closed = order?.status === 'CANCELLED' || order?.status === 'FAIL'
  const success = !!order?.codInitialized && !closed
  let heading = 'Không tìm thấy đơn hàng'
  if (loading) heading = 'Đang tải chi tiết đơn hàng…'
  else if (!isSignedIn) heading = 'Đăng nhập để xem đơn hàng'
  else if (closed) heading = 'Đơn hàng đã kết thúc'
  else if (success) heading = 'Đặt hàng COD thành công!'
  else if (order) heading = 'Đơn hàng đang chờ xác nhận COD'

  const lineItems = order?.items || order?.orderItems || []
  const orderCode = order?.orderCode || order?.orderNumber || orderNumberParam
  const canResume = checkoutAttempt?.placedOrder?.orderCode === orderCode
  const totalAmount = order?.finalPrice ?? order?.totalAmount ?? 0

  return (
    <div className='bg-paper text-ink'>
      <Container className='py-12'>
        <div className='mx-auto max-w-3xl space-y-6'>
          <Card className='border-ink bg-paper-2 rounded-[4px] border-2'>
            <CardContent className='space-y-4 p-8 text-center'>
              <div className='bg-signal text-ink mx-auto flex h-14 w-14 items-center justify-center rounded-full'>
                {success ? (
                  <CheckCircle2 className='h-8 w-8' />
                ) : (
                  <Package className='h-8 w-8' />
                )}
              </div>
              <h1 className='font-display-sport text-ink text-3xl'>
                {heading}
              </h1>
              {orderCode && (
                <p className='font-mono-spec text-ink text-sm'>
                  Mã đơn hàng: <span className='font-semibold'>{orderCode}</span>
                </p>
              )}
              {!!order && !success && !closed && canResume && (
                <Link href='/checkout' className='text-sm underline'>
                  Tiếp tục xác nhận COD
                </Link>
              )}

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
                    <span className='font-mono-spec font-medium'>
                      {order.paymentStatus === 'PAID'
                        ? 'Đã thanh toán'
                        : order.paymentStatus === 'REFUNDED'
                          ? 'Đã hoàn tiền'
                          : order.codInitialized && !closed
                            ? 'COD · Chờ thu tiền'
                            : 'Chưa thanh toán'}
                    </span>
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
