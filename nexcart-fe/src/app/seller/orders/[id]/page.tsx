'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  Clock,
  MapPin,
  Package,
  Truck,
  User,
  X
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'

import {
  orderKeys,
  useOrdersQuery,
  useUpdateOrderStatusMutation
} from '@/features/order/queries'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Order } from '@/types/entities/order'
import { OrderStatus } from '@/types/enums/order-status'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

// Status badge colors and labels
const statusConfig: Record<
  OrderStatus,
  {
    label: string
    variant: 'default' | 'secondary' | 'destructive' | 'outline'
  }
> = {
  [OrderStatus.PENDING]: { label: 'Đang xử lý', variant: 'secondary' },
  [OrderStatus.SHIPPING]: { label: 'Đang giao', variant: 'default' },
  [OrderStatus.SUCCESS]: { label: 'Hoàn thành', variant: 'outline' },
  [OrderStatus.FAIL]: { label: 'Thất bại', variant: 'destructive' },
  [OrderStatus.CANCELLED]: { label: 'Đã hủy', variant: 'destructive' }
}

// Timeline steps for order
const timelineSteps = [
  {
    status: OrderStatus.PENDING,
    title: 'Đơn hàng đã tạo',
    description: 'Đơn hàng đang chờ xác nhận'
  },
  {
    status: OrderStatus.SHIPPING,
    title: 'Đang giao hàng',
    description: 'Đơn hàng đã được giao cho đơn vị vận chuyển'
  },
  {
    status: OrderStatus.SUCCESS,
    title: 'Hoàn thành',
    description: 'Đơn hàng đã được giao thành công'
  }
]

// Customer Info Card
function CustomerInfoCard({ order }: { order: Order }) {
  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <User className='h-5 w-5' />
          Thông tin khách hàng
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='flex items-center gap-3'>
          <div className='bg-primary/10 rounded-full p-2'>
            <User className='text-primary h-4 w-4' />
          </div>
          <div>
            <p className='font-medium'>{order.buyer?.name || 'Khách hàng'}</p>
            <p className='text-muted-foreground text-sm'>Người mua</p>
          </div>
        </div>

        <Separator />

        <div className='flex items-start gap-3'>
          <div className='bg-primary/10 rounded-full p-2'>
            <MapPin className='text-primary h-4 w-4' />
          </div>
          <div>
            <p className='font-medium'>Địa chỉ giao hàng</p>
            <p className='text-muted-foreground text-sm'>
              {order.buyer_address_string ||
                `${order.buyer_address?.address || ''}`}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Order Items Table
function OrderItemsTable({ order }: { order: Order }) {
  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Package className='h-5 w-5' />
          Sản phẩm đặt hàng
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-16'>Ảnh</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className='text-right'>Đơn giá</TableHead>
              <TableHead className='text-right'>Số lượng</TableHead>
              <TableHead className='text-right'>Thành tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.order_items?.map((item, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Image
                    src={item.product_variant?.image_url || DEFAULT_IMAGE_URL}
                    alt={item.product_variant?.name || 'Product'}
                    width={48}
                    height={48}
                    className='rounded-md object-cover'
                  />
                </TableCell>
                <TableCell>
                  <div>
                    <p className='font-medium'>
                      {item.product_variant?.name || 'Sản phẩm'}
                    </p>
                    <p className='text-muted-foreground text-sm'>
                      SKU: {item.product_variant?.sku || 'N/A'}
                    </p>
                  </div>
                </TableCell>
                <TableCell className='text-right'>
                  {item.price_at_purchase?.toLocaleString('vi-VN')}đ
                </TableCell>
                <TableCell className='text-right'>{item.quantity}</TableCell>
                <TableCell className='text-right font-medium'>
                  {(item.price_at_purchase * item.quantity).toLocaleString(
                    'vi-VN'
                  )}
                  đ
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Separator className='my-4' />

        {/* Order Summary */}
        <div className='space-y-2'>
          <div className='flex justify-between text-sm'>
            <span className='text-muted-foreground'>Tạm tính</span>
            <span>
              {(order.final_price - order.shipping_fee).toLocaleString('vi-VN')}đ
            </span>
          </div>
          <div className='flex justify-between text-sm'>
            <span className='text-muted-foreground'>Phí vận chuyển</span>
            <span>{order.shipping_fee?.toLocaleString('vi-VN')}đ</span>
          </div>
          <Separator />
          <div className='flex justify-between font-semibold'>
            <span>Tổng cộng</span>
            <span className='text-primary text-lg'>
              {order.final_price?.toLocaleString('vi-VN')}đ
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Order Timeline Component
function OrderTimeline({ order }: { order: Order }) {
  const currentStatusIndex = timelineSteps.findIndex(
    (step) => step.status === order.status
  )
  const isCancelled =
    order.status === OrderStatus.CANCELLED || order.status === OrderStatus.FAIL

  return (
    <Card className='border-border/40 shadow-sm'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Clock className='h-5 w-5' />
          Lịch sử đơn hàng
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='space-y-4'>
          {timelineSteps.map((step, index) => {
            const isCompleted = index <= currentStatusIndex && !isCancelled
            const isCurrent = index === currentStatusIndex && !isCancelled

            return (
              <div key={step.status} className='flex gap-4'>
                <div className='flex flex-col items-center'>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      isCompleted
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {isCompleted && <Check className='h-4 w-4' />}
                  </div>
                  {index < timelineSteps.length - 1 && (
                    <div
                      className={`h-8 w-0.5 ${
                        index < currentStatusIndex && !isCancelled
                          ? 'bg-primary'
                          : 'bg-muted'
                      }`}
                    />
                  )}
                </div>
                <div className='pb-4'>
                  <p
                    className={`font-medium ${isCurrent ? 'text-primary' : ''}`}
                  >
                    {step.title}
                  </p>
                  <p className='text-muted-foreground text-sm'>
                    {step.description}
                  </p>
                </div>
              </div>
            )
          })}

          {isCancelled && (
            <div className='flex gap-4'>
              <div className='flex flex-col items-center'>
                <div className='bg-destructive text-destructive-foreground flex h-8 w-8 items-center justify-center rounded-full'>
                  <X className='h-4 w-4' />
                </div>
              </div>
              <div>
                <p className='text-destructive font-medium'>
                  {order.status === OrderStatus.CANCELLED
                    ? 'Đã hủy'
                    : 'Thất bại'}
                </p>
                <p className='text-muted-foreground text-sm'>
                  {order.status === OrderStatus.CANCELLED
                    ? 'Đơn hàng đã bị hủy'
                    : 'Giao hàng không thành công'}
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Main Order Detail Page
export default function SellerOrderDetailPage() {
  const params = useParams()
  const queryClient = useQueryClient()
  const orderId = params.id as string

  // Fetch order details
  const { data: orders, isLoading } = useOrdersQuery()

  const order = orders?.find((o) => o.id.toString() === orderId)

  // Update order status mutation
  const updateStatusMutation = useUpdateOrderStatusMutation()

  const handleUpdateStatus = (newStatus: OrderStatus) => {
    updateStatusMutation.mutate(
      {
        orderId,
        status: newStatus
      },
      {
        onSuccess: () => {
          toast.success('Cập nhật trạng thái thành công!')
          queryClient.invalidateQueries({ queryKey: orderKeys.list() })
        },
        onError: () => {
          toast.error('Đã có lỗi xảy ra!')
        }
      }
    )
  }

  if (isLoading) {
    return (
      <div className='space-y-6 p-6'>
        <Skeleton className='h-10 w-64' />
        <div className='grid gap-6 lg:grid-cols-3'>
          <Skeleton className='h-64 lg:col-span-2' />
          <Skeleton className='h-64' />
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className='flex flex-col items-center justify-center p-12'>
        <Package className='text-muted-foreground mb-4 h-16 w-16' />
        <h2 className='mb-2 text-xl font-semibold'>Không tìm thấy đơn hàng</h2>
        <p className='text-muted-foreground mb-4'>
          Đơn hàng này không tồn tại hoặc đã bị xóa
        </p>
        <Link href='/seller/orders'>
          <Button>Quay lại danh sách</Button>
        </Link>
      </div>
    )
  }

  const canAccept = order.status === OrderStatus.PENDING
  const canCancel =
    order.status === OrderStatus.PENDING ||
    order.status === OrderStatus.SHIPPING

  return (
    <div className='space-y-6 p-6'>
      {/* Header */}
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-4'>
          <Link href='/seller/orders'>
            <Button variant='ghost' size='icon'>
              <ArrowLeft className='h-5 w-5' />
            </Button>
          </Link>
          <div>
            <div className='flex items-center gap-3'>
              <h1 className='text-2xl font-semibold tracking-tight'>
                Đơn hàng #{order.order_code}
              </h1>
              <Badge variant={statusConfig[order.status].variant}>
                {statusConfig[order.status].label}
              </Badge>
            </div>
            <p className='text-muted-foreground text-sm'>
              Ngày tạo:{' '}
              {order.created_at
                ? new Date(order.created_at).toLocaleDateString('vi-VN')
                : 'N/A'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='flex gap-2'>
          {canAccept && (
            <Button
              onClick={() => handleUpdateStatus(OrderStatus.SHIPPING)}
              disabled={updateStatusMutation.isPending}
            >
              <Truck className='mr-2 h-4 w-4' />
              Xác nhận & Giao hàng
            </Button>
          )}

          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant='destructive'>
                  <X className='mr-2 h-4 w-4' />
                  Hủy đơn
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Hủy đơn hàng?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Bạn có chắc chắn muốn hủy đơn hàng này không? Hành động này
                    không thể hoàn tác.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Quay lại</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleUpdateStatus(OrderStatus.CANCELLED)}
                    className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  >
                    Hủy đơn
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Content Grid */}
      <div className='grid gap-6 lg:grid-cols-3'>
        {/* Left Column - Order Items */}
        <div className='space-y-6 lg:col-span-2'>
          <OrderItemsTable order={order} />
        </div>

        {/* Right Column - Customer Info & Timeline */}
        <div className='space-y-6'>
          <CustomerInfoCard order={order} />
          <OrderTimeline order={order} />
        </div>
      </div>
    </div>
  )
}
