'use client'

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable
} from '@tanstack/react-table'
import { EllipsisIcon, Trash2Icon } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useCallback, useRef, useEffect, useState } from 'react'
import { IoMdAdd } from 'react-icons/io'
import { RiSubtractFill } from 'react-icons/ri'
import { toast } from 'sonner'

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
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Container } from '@/components/ui/container'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { useOrder } from '@/contexts/order-context'
import { useCart } from '@/hooks/useCart'
import { useAuth } from '@/providers/AuthProvider'
import type { CartItem } from '@/stores/useCartStore'
import { OrderItem } from '@/types/entities/order'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export default function CartPage() {
  const router = useRouter()
  const { isSignedIn } = useAuth()
  const { setOrderItems, setCheckoutDraft } = useOrder()
  const {
    cart,
    setCart,
    updateCartQuantity,
    removeFromCart,
    refetchCart,
    updateCartQuantityOptimistic
  } = useCart()

  const pendingUpdates = useRef(new Map<string, CartItem>())
  const activeWrite = useRef<Promise<boolean> | null>(null)
  const navigating = useRef(false)
  const [updateRevision, setUpdateRevision] = useState(0)
  const [preparingCheckout, setPreparingCheckout] = useState(false)

  const flushCartUpdates = useCallback(async () => {
    while (activeWrite.current) {
      if (!(await activeWrite.current)) return false
    }
    if (!pendingUpdates.current.size) return true

    const batch = [...pendingUpdates.current.values()]
    pendingUpdates.current.clear()
    const write = Promise.all(
      batch.map(({ product_variant, quantity }) =>
        updateCartQuantity(product_variant.sku, quantity)
      )
    )
      .then((results) => results.every(Boolean))
      .finally(() => {
        activeWrite.current = null
      })
    activeWrite.current = write
    return write
  }, [updateCartQuantity])

  const handleChangeQuantity = (product_variant_id: number, inc: boolean) => {
    if (navigating.current) return
    const { cart: cloneCart, changedItem } = updateCartQuantityOptimistic(
      product_variant_id,
      inc
    )
    if (cloneCart) setCart(cloneCart)
    if (isSignedIn && changedItem) {
      pendingUpdates.current.set(changedItem.product_variant.sku, changedItem)
      setUpdateRevision((revision) => revision + 1)
    }
  }

  useEffect(() => {
    if (!pendingUpdates.current.size || !isSignedIn) return
    const timer = setTimeout(() => void flushCartUpdates(), 1000)
    return () => clearTimeout(timer)
  }, [flushCartUpdates, isSignedIn, updateRevision])

  const handleDeleteItemCart = ({ product_variant }: CartItem) => {
    if (navigating.current) return
    pendingUpdates.current.delete(product_variant.sku)
    removeFromCart(product_variant.id)
  }

  const columns: ColumnDef<CartItem>[] = [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && 'indeterminate')
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label='Chọn tất cả'
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label='Chọn sản phẩm'
        />
      ),
      size: 40
    },
    {
      id: 'avatar',
      header: 'Ảnh',
      accessorFn: (row) => row.product_variant.image_url,
      cell: ({ row }) => (
        <Image
          width={64}
          height={64}
          src={row.getValue('avatar') || DEFAULT_IMAGE_URL}
          alt={String(row.getValue('name') || 'Sản phẩm')}
          className='border-rule bg-paper-2 size-16 rounded-[4px] border object-cover'
        />
      ),
      size: 72
    },
    {
      id: 'name',
      header: 'Sản phẩm',
      accessorFn: (row) => row.product_variant.name,
      cell: ({ row }) => (
        <div className='text-ink font-medium'>{row.getValue('name')}</div>
      )
    },
    {
      id: 'price',
      header: 'Đơn giá',
      accessorFn: (row) => row.product_variant.price,
      cell: ({ row }) => (
        <div className='font-mono-spec text-sm'>
          {Number(row.getValue('price')).toLocaleString('vi-VN')}đ
        </div>
      ),
      size: 110
    },
    {
      header: 'Số lượng',
      accessorKey: 'quantity',
      cell: ({ row }) => (
        <div className='border-rule flex w-fit items-center justify-between rounded-[4px] border p-0.5'>
          <Button
            variant='ghost'
            size='icon'
            className='h-7 w-7'
            onClick={() => {
              handleChangeQuantity(row.original.product_variant.id, false)
            }}
          >
            <RiSubtractFill className='h-4 w-4' />
          </Button>
          <input
            value={row.getValue('quantity')}
            readOnly
            className='font-mono-spec w-10 border-none bg-transparent text-center text-sm outline-none'
          />
          <Button
            variant='ghost'
            size='icon'
            className='h-7 w-7'
            onClick={() => {
              handleChangeQuantity(row.original.product_variant.id, true)
            }}
          >
            <IoMdAdd className='h-4 w-4' />
          </Button>
        </div>
      ),
      size: 120
    },
    {
      id: 'totalPrice',
      header: () => <div className='text-right'>Thành tiền</div>,
      cell: ({ row }) => (
        <div className='font-mono-spec text-ink text-right font-medium'>
          {(
            Number(row.getValue('price')) * Number(row.getValue('quantity'))
          ).toLocaleString('vi-VN')}
          đ
        </div>
      ),
      size: 120
    },
    {
      header: () => <div className='text-right'>Thao tác</div>,
      accessorKey: 'actions',
      cell: ({ row }) => (
        <div className='flex items-center justify-end gap-1'>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type='button'
                className='hover:bg-destructive/15 hover:text-destructive cursor-pointer rounded-[4px] p-1.5 transition-colors duration-150'
                aria-label='Xóa sản phẩm'
              >
                <Trash2Icon className='size-4' />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Bạn có chắc chắn muốn xóa?</AlertDialogTitle>
                <AlertDialogDescription>
                  Hành động này sẽ xóa sản phẩm khỏi giỏ hàng của bạn.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => handleDeleteItemCart(row.original)}
                >
                  Xóa
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <button
            type='button'
            className='hover:bg-paper-2 cursor-pointer rounded-[4px] p-1.5 transition-colors duration-150'
            onClick={() =>
              router.push(
                `/product/${row.original.product_variant.product.slug}`
              )
            }
            aria-label='Xem chi tiết'
          >
            <EllipsisIcon className='size-4' />
          </button>
        </div>
      ),
      size: 84
    }
  ]

  const table = useReactTable({
    data: cart?.cart_items || [],
    columns,
    getRowId: (item) => item.product_variant.sku,
    getCoreRowModel: getCoreRowModel()
  })

  const totalPrice = () => {
    if (!cart) return 0
    return table.getRowModel().rows.reduce((sum, row) => {
      if (!row.getIsSelected()) return sum
      return (
        sum +
        Number(row.original.product_variant.price) *
          Number(row.original.quantity)
      )
    }, 0)
  }

  const handleCheckout = async () => {
    if (navigating.current) return
    const selectedSkus = new Set(table.getSelectedRowModel().rows.map(
      (row) => row.original.product_variant.sku
    ))
    if (!selectedSkus.size) {
      toast.error('Bạn chưa chọn sản phẩm!')
      return
    }

    if (!isSignedIn) {
      toast.error('Bạn phải đăng nhập để có thể thực hiện thanh toán!', {
        position: 'top-right'
      })
      router.push('/sign-in?redirect_url=/cart')
      return
    }

    navigating.current = true
    setPreparingCheckout(true)
    if (!(await flushCartUpdates())) {
      navigating.current = false
      setPreparingCheckout(false)
      return
    }

    const latestCart = await refetchCart()
    const selectedRows = latestCart?.cart_items.filter((item) =>
      selectedSkus.has(item.product_variant.sku)
    )
    if (!latestCart || !selectedRows || selectedRows.length !== selectedSkus.size) {
      toast.error('Giỏ hàng vừa thay đổi. Vui lòng chọn lại sản phẩm.')
      navigating.current = false
      setPreparingCheckout(false)
      return
    }

    const order_items: OrderItem[] = selectedRows.map((item) => ({
      product_variant: item.product_variant,
      quantity: item.quantity,
      price_at_purchase: item.product_variant.price
    }))

    setOrderItems(order_items)
    setCheckoutDraft({
      mode: 'cart',
      cartId: latestCart.serverId || String(latestCart.id),
      selectedSkus: selectedRows.map((i) => i.product_variant.sku),
      items: selectedRows.map((item) => ({
        productId: String(item.product_variant.product?.id ?? 0),
        productVariantId: item.product_variant.id,
        sku: item.product_variant.sku,
        productName:
          item.product_variant.product?.name || item.product_variant.name,
        variantName: item.product_variant.name,
        productSlug: item.product_variant.product?.slug || '',
        imageUrl: item.product_variant.image_url || DEFAULT_IMAGE_URL,
        unitPrice: item.product_variant.price,
        quantity: item.quantity,
        stock:
          item.product_variant.stock ??
          item.product_variant.shop_product_variants?.[0]?.stock_quantity ??
          999
      }))
    })
    router.push('/checkout')
  }

  return (
    <div className='bg-paper text-ink'>
      <Container className='py-10'>
        <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
          <div className='lg:col-span-2'>
            <h1 className='font-display-sport text-ink border-ink mb-6 border-b-2 pb-3 text-3xl'>
              Giỏ hàng của bạn
            </h1>
            {!cart || !cart?.cart_items?.length ? (
              <Card className='border-rule bg-paper-2 rounded-[4px] border'>
                <CardContent className='p-8 text-center'>
                  <p className='text-muted-ink mb-4 text-sm'>
                    Giỏ hàng của bạn đang trống.
                  </p>
                  <Button
                    variant='outline'
                    onClick={() => router.push('/product')}
                  >
                    Khám phá sản phẩm
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className='border-rule bg-paper rounded-[4px] border'>
                <CardContent className='overflow-x-auto p-4'>
                  <Table className='table-fixed'>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow
                          key={headerGroup.id}
                          className='border-ink border-b-2 hover:bg-transparent'
                        >
                          {headerGroup.headers.map((header) => (
                            <TableHead
                              key={header.id}
                              style={{ width: `${header.getSize()}px` }}
                            >
                              {header.isPlaceholder
                                ? null
                                : flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                  )}
                            </TableHead>
                          ))}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row) => (
                          <TableRow
                            key={row.id}
                            data-state={row.getIsSelected() && 'selected'}
                          >
                            {row.getVisibleCells().map((cell) => (
                              <TableCell key={cell.id}>
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext()
                                )}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={columns.length}
                            className='h-24 text-center'
                          >
                            Không có sản phẩm.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                    <TableFooter className='border-ink border-t-2 bg-transparent'>
                      <TableRow className='hover:bg-transparent'>
                        <TableCell colSpan={5} className='font-medium'>
                          Tổng tạm tính
                        </TableCell>
                        <TableCell colSpan={2} className='text-right'>
                          <div className='font-mono-spec text-ink text-lg font-medium'>
                            {totalPrice()?.toLocaleString('vi-VN') || 0}đ
                          </div>
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>

          <div className='lg:col-span-1'>
            <Card className='border-ink bg-paper-2 sticky top-28 rounded-[4px] border'>
              <CardContent className='p-6'>
                <h2 className='font-display-sport text-ink border-ink mb-4 border-b-2 pb-2 text-xl'>
                  Tóm tắt đơn hàng
                </h2>

                <div className='my-4 space-y-2.5 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Tổng tiền hàng</span>
                    <span className='font-mono-spec text-ink'>
                      {totalPrice()?.toLocaleString('vi-VN') || 0}đ
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Phí vận chuyển</span>
                    <span className='font-mono-spec text-muted-ink'>
                      Tính khi thanh toán
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-ink'>Giảm giá</span>
                    <span className='font-mono-spec text-ink'>0đ</span>
                  </div>
                </div>

                <Separator className='bg-rule' />

                <div className='my-4 flex items-end justify-between'>
                  <span className='font-semibold'>Tổng cộng</span>
                  <span className='font-mono-spec text-ink text-xl font-medium'>
                    {totalPrice()?.toLocaleString('vi-VN') || 0}đ
                  </span>
                </div>

                <Button
                  disabled={preparingCheckout}
                  onClick={handleCheckout}
                  className='font-display-sport w-full text-base'
                  size='lg'
                >
                  Thanh toán ngay
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </div>
  )
}
