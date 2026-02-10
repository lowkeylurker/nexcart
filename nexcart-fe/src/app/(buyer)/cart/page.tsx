'use client'

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getGroupedRowModel,
  useReactTable
} from '@tanstack/react-table'
import { ChevronDown, ChevronUp, EllipsisIcon, Trash2Icon } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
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
  const { setOrderItems } = useOrder()
  const {
    cart,
    setCart,
    updateCartQuantity,
    removeFromCart,
    updateCartQuantityOptimistic
  } = useCart()

  const [pendingUpdates, setPendingUpdates] = useState<Map<string, CartItem>>(
    new Map()
  )

  const handleChangeQuantity = (product_variant_id: number, inc: boolean) => {
    const { cart: cloneCart, changedItem } = updateCartQuantityOptimistic(
      product_variant_id,
      inc
    )

    if (cloneCart) {
      setCart(cloneCart)
    }

    if (isSignedIn && changedItem) {
      const newMap = new Map(pendingUpdates)
      newMap.set(String(product_variant_id), changedItem)
      setPendingUpdates(newMap)
    }
  }

  // Debounce update API
  useEffect(() => {
    if (!pendingUpdates.size || !isSignedIn) return
    const timer = setTimeout(async () => {
      const updates = Array.from(pendingUpdates.values())
      await Promise.all(
        updates.map(({ product_variant, quantity }) =>
          updateCartQuantity(product_variant.id, quantity)
        )
      )
      setPendingUpdates(new Map())
    }, 1000)

    return () => clearTimeout(timer)
  }, [pendingUpdates, isSignedIn, updateCartQuantity])

  const handleDeleteItemCart = ({ product_variant }: CartItem) => {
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
          aria-label='Select all'
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label='Select row'
        />
      ),
      size: 30
    },
    {
      id: 'sellerId',
      header: 'Người bán',
      accessorFn: (row) => row.product_variant.product.seller.id,
      cell: ({ row }) => (
        <div className='line-clamp-1 text-ellipsis'>
          {row.original.product_variant.product.seller.name}
        </div>
      ),
      size: 60,
      enableGrouping: true,
      enableHiding: true
    },
    {
      id: 'avatar',
      header: 'Ảnh',
      accessorFn: (row) => row.product_variant.imageUrl,
      cell: ({ row }) => (
        <Image
          width={64}
          height={64}
          src={row.getValue('avatar') || DEFAULT_IMAGE_URL}
          alt={row.getValue('name')}
          className='size-16 rounded object-cover'
        />
      ),
      size: 64
    },
    {
      id: 'name',
      header: 'Tên sản phẩm',
      accessorFn: (row) => row.product_variant.name,
      cell: ({ row }) => (
        <div className='font-medium'>{row.getValue('name')}</div>
      )
    },
    {
      id: 'price',
      header: 'Giá sản phẩm',
      accessorFn: (row) => row.product_variant.price,
      cell: ({ row }) => (
        <div>
          {Number(row.getValue('price')).toLocaleString('vi-VN')}
          <sup>đ</sup>
        </div>
      ),
      size: 80
    },
    {
      header: 'Số lượng',
      accessorKey: 'quantity',
      cell: ({ row }) => {
        return (
          <div className='flex w-fit items-center justify-between rounded-lg border p-1'>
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
              className='w-10 border-none bg-transparent text-center text-sm outline-none'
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
        )
      },
      size: 80
    },
    {
      id: 'totalPrice',
      header: () => <div className='text-right'>Thành tiền</div>,
      cell: ({ row }) => {
        return (
          <div className='text-right font-semibold'>
            {(
              Number(row.getValue('price')) * Number(row.getValue('quantity'))
            ).toLocaleString('vi-VN')}
            <sup>đ</sup>
          </div>
        )
      },
      size: 80
    },
    {
      header: () => <div className='text-right'>Thao tác</div>,
      accessorKey: 'actions',
      cell: ({ row }) => (
        <div className='flex items-center justify-end gap-1'>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <div className='cursor-pointer rounded-md p-1.5 transition-all hover:bg-red-200 hover:text-red-500 hover:duration-300 hover:ease-in-out'>
                <Trash2Icon className='size-4' />
              </div>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Bạn có chắc chắn muốn xóa?</AlertDialogTitle>
                <AlertDialogDescription>
                  Hành động này sẽ không thể khôi phục.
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
          <div
            className='cursor-pointer rounded-md p-1.5 transition-all hover:bg-gray-200 hover:duration-300 hover:ease-in-out'
            onClick={() =>
              router.push(
                `/product/${row.original.product_variant.product.slug}`
              )
            }
          >
            <EllipsisIcon className='size-4' />
          </div>
        </div>
      ),
      size: 80
    }
  ]

  const [grouping, setGrouping] = useState(['sellerId'])
  // const [expanding, setExpanding] = useState<ExpandedState>(true)

  const table = useReactTable({
    data: cart?.cart_items || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    state: {
      grouping,
      expanded: true,
      columnVisibility: {
        sellerId: false
      }
    },
    onGroupingChange: setGrouping
    // onExpandedChange: setExpanding
  })

  const totalPrice = () => {
    if (!cart) return 0
    const rows = table.getRowModel().rows
    const result = rows.reduce((sum, row) => {
      let temp = 0
      if (row.getIsSelected() && !row.getIsGrouped()) {
        temp += Number(row.getValue('price')) * Number(row.getValue('quantity'))
      }
      return sum + temp
    }, 0)
    return result
  }

  const handleCheckout = () => {
    const rows = table.getRowModel().rows
    const selectedRows = rows
      .filter((row) => row.getIsSelected() && !row.getIsGrouped())
      .map((row) => {
        return {
          product_variant: row.original.product_variant,
          quantity: Number(row.getValue('quantity'))
        }
      })
    if (!selectedRows.length) {
      toast.error('Bạn chưa chọn sản phẩm!')
      return
    }

    if (!isSignedIn) {
      toast.error('Bạn phải đăng nhập để có thể thực hiện thanh toán!', {
        position: 'top-right'
      })
      return
    }

    const order_items: OrderItem[] = selectedRows.map((item) => {
      return {
        productVariant: item.product_variant,
        quantity: item.quantity || 1,
        priceAtPurchase: item.product_variant.price
      }
    })

    setOrderItems(order_items)
    router.push('/checkout/1')
  }

  return (
    <div className='dark:bg-background bg-muted/30'>
      <Container className='py-12'>
        <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
          {/* Cart Items Section */}
          <div className='lg:col-span-2'>
            <h1 className='text-foreground mb-6 text-3xl font-bold tracking-tight'>
              Giỏ Hàng Của Bạn
            </h1>
            {!cart || !cart?.cart_items?.length ? (
              <Card className='border-border/40 shadow-sm'>
                <CardContent className='p-6'>
                  <p className='text-muted-foreground text-center'>
                    Giỏ hàng của bạn đang trống.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className='border-border/40 shadow-sm'>
                <CardContent className='overflow-x-auto p-4'>
                  <Table className='table-fixed'>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow
                          key={headerGroup.id}
                          className='hover:bg-transparent'
                        >
                          {headerGroup.headers.map((header) => {
                            return (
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
                            )
                          })}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {table?.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => {
                          if (row.getIsGrouped()) {
                            return (
                              <TableRow
                                key={row.id}
                                className='bg-muted/50 hover:bg-muted cursor-pointer'
                              >
                                <TableCell colSpan={1}>
                                  <Checkbox
                                    checked={row.getIsSelected()}
                                    onCheckedChange={(value) =>
                                      row.toggleSelected(!!value)
                                    }
                                    aria-label='Select row'
                                  />
                                </TableCell>
                                <TableCell colSpan={columns.length - 3}>
                                  <div className='flex items-center gap-2'>
                                    <Image
                                      src={
                                        row.subRows[0]?.original.product_variant
                                          .product.seller.user.avatar
                                      }
                                      alt=''
                                      width={32}
                                      height={32}
                                      className='h-8 w-8 rounded-full object-cover'
                                    />
                                    <span className='text-sm'>
                                      {
                                        row.subRows[0]?.original.product_variant
                                          .product.seller.name
                                      }{' '}
                                      <span className='font-semibold'>
                                        ({row.subRows.length} sản phẩm)
                                      </span>
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {row.getCanExpand() && (
                                    <div className='flex cursor-pointer justify-end'>
                                      {row.getIsExpanded() ? (
                                        <ChevronUp className='h-5 w-5' />
                                      ) : (
                                        <ChevronDown className='h-5 w-5' />
                                      )}
                                    </div>
                                  )}
                                </TableCell>
                              </TableRow>
                            )
                          }
                          return (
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
                          )
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={columns.length}
                            className='h-24 text-center'
                          >
                            No results.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                    <TableFooter className='bg-transparent'>
                      <TableRow className='hover:bg-transparent'>
                        <TableCell colSpan={6}>Tổng thành tiền</TableCell>
                        <TableCell className='text-right'>
                          <div className='text-right text-lg font-bold'>
                            {totalPrice()?.toLocaleString('vi-VN') || 0}
                            <sup>đ</sup>
                          </div>
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary Section */}
          <div className='lg:col-span-1'>
            <Card className='border-border/40 bg-muted/50 sticky top-32 shadow-sm'>
              <CardContent className='p-6'>
                <h2 className='text-muted-foreground mb-4 text-center text-sm font-semibold tracking-wide uppercase'>
                  Tóm tắt đơn hàng
                </h2>

                <Separator />

                <div className='my-4 space-y-2 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>
                      Tổng thành tiền
                    </span>
                    <span>
                      {totalPrice()?.toLocaleString('vi-VN') || 0}
                      <sup>đ</sup>
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>
                      Phí vận chuyển
                    </span>
                    <span>
                      {(0).toLocaleString('vi-VN')}
                      <sup>đ</sup>
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Giảm giá</span>
                    <span>
                      {(0).toLocaleString('vi-VN')}
                      <sup>đ</sup>
                    </span>
                  </div>
                </div>

                <Separator />

                <div className='my-4 flex items-end justify-between'>
                  <span className='font-semibold'>Tổng tiền</span>
                  <span className='text-primary text-xl font-bold'>
                    {totalPrice()?.toLocaleString('vi-VN') || 0}
                    <sup>đ</sup>
                  </span>
                </div>

                <Button onClick={handleCheckout} className='w-full' size='lg'>
                  Thanh toán
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </div>
  )
}
