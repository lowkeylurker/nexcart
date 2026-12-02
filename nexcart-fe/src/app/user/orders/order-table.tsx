/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { CheckedState } from '@radix-ui/react-checkbox'
import {
  ColumnDef,
  ColumnFilter,
  flexRender,
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  HeaderContext,
  Row,
  useReactTable
} from '@tanstack/react-table'
import {
  ChevronDownIcon,
  ChevronFirstIcon,
  ChevronLastIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CircleAlertIcon,
  CircleXIcon,
  Columns3Icon,
  EllipsisIcon,
  FilterIcon,
  ListFilterIcon,
  TrashIcon
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { useOrdersQuery } from '@/features/order/queries'
import { useAuth } from '@/providers/AuthProvider'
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
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Pagination,
  PaginationContent,
  PaginationItem
} from '@/components/ui/pagination'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { ApiOrder, Order, OrderItem } from '@/types/entities/order'
import { ShippingMethod } from '@/types/enums/checkout'
import { OrderStatus } from '@/types/enums/order-status'
import { DEFAULT_IMAGE_URL, MAP_ORDER_STATUS } from '@/utils/constants'
import { getAddressString } from '@/utils/helpers'

// Custom filter function for multi-column searching
const multiColumnFilterFn = (
  row: Row<Order>,
  _columnId: string,
  filterValue: string
) => {
  const searchableRowContent =
    `${row.original.order_code} ${row.original.shop?.name || ''}`.toLowerCase()
  const searchTerm = (filterValue ?? '').toLowerCase()
  return searchableRowContent.includes(searchTerm)
}

const statusFilterFn = (
  row: Row<Order>,
  columnId: string,
  filterValue: string
) => {
  if (!filterValue?.length) return true
  const status = row.getValue<OrderStatus>(columnId)
  return filterValue.includes(status)
}

const columns: ColumnDef<Order>[] = [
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
    size: 20,
    enableSorting: false,
    enableHiding: false
  },
  {
    id: 'orderCode',
    header: 'Mã đơn hàng',
    accessorKey: 'order_code',
    cell: ({ row }) => (
      <div className='font-mono-spec overflow-x-hidden font-medium text-ellipsis'>
        {row.original.order_code}
      </div>
    ),
    filterFn: multiColumnFilterFn,
    enableHiding: false,
    size: 130
  },
  {
    id: 'shopName',
    header: 'Cửa hàng',
    accessorFn: (row) => row.shop?.name || 'NexCart Badminton Official',
    cell: ({ row }) => (
      <div className='overflow-x-hidden font-medium text-ellipsis'>
        {row.original.shop?.name || 'NexCart Badminton Official'}
      </div>
    ),
    size: 120
  },
  {
    id: 'order_items',
    header: 'Danh sách sản phẩm',
    accessorKey: 'order_items',
    size: 200,
    cell: ({ row }) => (
      <>
        {row
          .getValue<OrderItem[]>('order_items')
          .slice(0, 2)
          .map((item, index) => (
            <div
              key={`${item.product_variant.id}-${index}`}
              className={`flex items-center gap-2 ${
                index != row.getValue<OrderItem[]>('order_items').length - 1 &&
                'mb-2'
              }`}
            >
              <div>
                <Image
                  src={item.product_variant.image_url || DEFAULT_IMAGE_URL}
                  alt={item.product_variant.name || ''}
                  width={40}
                  height={40}
                  className='size-10 rounded-md border border-gray-300 object-cover p-0.5'
                />
              </div>
              <div className='flex-1'>
                <div className='line-clamp-1'>{item.product_variant.name}</div>
                <div className='text-muted-foreground line-clamp-1 text-xs'>
                  Loại: {item.product_variant.name}
                </div>
              </div>
            </div>
          ))}
        {row.getValue<OrderItem[]>('order_items').length > 2 && (
          <div className='text-muted-foreground mt-2'>
            + {row.getValue<OrderItem[]>('order_items').length - 2} sản phẩm
          </div>
        )}
      </>
    )
  },
  {
    id: 'shipping_method',
    header: () => <div className='flex-1 text-center'>Đơn vị vận chuyển</div>,
    accessorKey: 'shipping_method',
    size: 80,
    cell: ({ row }) => (
      <div className='text-center'>
        {row.getValue('shipping_method') === ShippingMethod.GHN
          ? 'Giao hàng nhanh'
          : 'Giao hàng tiết kiệm'}
      </div>
    )
  },
  {
    id: 'buyerAddressString',
    header: 'Địa chỉ nhận hàng',
    accessorKey: 'buyerAddressString'
  },
  {
    id: 'status',
    header: () => <div className='w-full text-center'>Trạng thái</div>,
    accessorKey: 'status',
    cell: ({ row }) => (
      <div className='flex items-center justify-center'>
        <Badge
          className={cn(
            row.getValue('status') === OrderStatus.CANCELLED &&
              'bg-muted-foreground/60 text-primary-foreground',
            row.getValue('status') === OrderStatus.PENDING && 'bg-red-500',
            row.getValue('status') === OrderStatus.CONFIRMED && 'bg-blue-600',
            row.getValue('status') === OrderStatus.SHIPPING && 'bg-amber-400',
            row.getValue('status') === OrderStatus.SUCCESS && 'bg-green-600',
            row.getValue('status') === OrderStatus.FAIL && 'bg-gray-600'
          )}
        >
          {MAP_ORDER_STATUS[row.original.status]}
        </Badge>
        <span className='ml-2 text-xs'>
          {row.original.payment_status === 'PAID'
            ? 'Đã thanh toán'
            : row.original.payment_status === 'REFUNDED'
              ? 'Đã hoàn tiền'
              : 'Chưa thanh toán'}
        </span>
      </div>
    ),
    size: 100,
    filterFn: statusFilterFn
  },
  {
    id: 'final_price',
    header: 'Giá trị đơn hàng',
    accessorKey: 'final_price',
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue('final_price'))
      const formatted = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(amount)
      return <div className='text-lg font-bold text-red-500'>{formatted}</div>
    },
    size: 80
  },
  {
    id: 'actions',
    header: () => <div className='text-center'>Thao tác</div>,
    cell: ({ row }) => <RowActions orderCode={row.original.order_code} />,
    size: 60,
    enableHiding: false
  }
]

const EMPTY_ORDERS: ApiOrder[] = []

export default function OrderTable() {
  const { user } = useAuth()
  return <BuyerOrderTable key={user?.id ?? 'guest'} />
}

function BuyerOrderTable() {
  const id = useId()
  const queryClient = useQueryClient()
  const [columnFilters, setColumnFilters] = useState<ColumnFilter[]>([])
  const [columnVisibility, setColumnVisibility] = useState({})
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const inputRef = useRef<HTMLInputElement>(null)

  const [sorting, setSorting] = useState([
    {
      id: 'orderCode',
      desc: false
    }
  ])

  const { data: rawOrders = EMPTY_ORDERS } = useOrdersQuery()
  const [data, setData] = useState<Order[]>([])

  useEffect(() => {
    let active = true
    Promise.all(
      (rawOrders as ApiOrder[]).map(async (raw) => {
        const buyerAddress = {
          id: raw.buyerAddress?.id,
          address: raw.buyerAddress?.address || '',
          province_id: raw.buyerAddress?.provinceId ?? 0,
          district_id: raw.buyerAddress?.districtId ?? 0,
          ward_code: raw.buyerAddress?.wardCode ?? ''
        }
        const buyerAddressString = buyerAddress.address
          ? await getAddressString(buyerAddress, queryClient).catch(
              () => buyerAddress.address
            )
          : ''

        return {
          id: Number(raw.id) || 0,
          order_code: raw.orderCode || raw.orderNumber || '',
          final_price: raw.finalPrice ?? raw.totalAmount ?? 0,
          status: raw.status as OrderStatus,
          payment_status: raw.paymentStatus,
          note: raw.note ?? undefined,
          shipping_fee: raw.shippingFee ?? 0,
          shipping_method: raw.shippingMethod || ShippingMethod.GHN,
          created_at: raw.createdAt ? new Date(raw.createdAt) : undefined,
          updated_at: raw.updatedAt ? new Date(raw.updatedAt) : undefined,
          buyer_address: buyerAddress,
          buyer_address_string: buyerAddressString,
          buyer: { id: '', name: '', addresses: [] } as unknown as Order['buyer'],
          seller: {
            id: '',
            name: raw.shop?.name || 'NexCart Badminton Official'
          } as unknown as Order['seller'],
          shop: {
            id: raw.shop?.id ?? 1,
            name: raw.shop?.name || 'NexCart Badminton Official'
          } as unknown as Order['shop'],
          order_items: (raw.orderItems || raw.items || []).map((item, idx) => ({
            quantity: item.quantity,
            price_at_purchase: item.priceAtPurchase ?? item.unitPrice ?? 0,
            product_variant: {
              id: item.productVariant?.id ?? idx + 1,
              sku: item.productVariant?.sku ?? item.sku ?? '',
              name:
                item.productVariant?.product?.name
                  ? `${item.productVariant.product.name} (${item.productVariant.name})`
                  : item.productName || item.productVariant?.name || 'Sản phẩm',
              price: item.priceAtPurchase ?? item.unitPrice ?? 0,
              discount: 0,
              weight: 100,
              length: 68,
              width: 24,
              height: 4,
              image_url:
                item.productVariant?.imageUrl ||
                item.productVariant?.product?.thumbnailUrl ||
                DEFAULT_IMAGE_URL,
              shop_product_variants: [],
              product_variant_option_values: []
            }
          }))
        } as unknown as Order
      })
    ).then((res) => {
      if (active) setData(res)
    })
    return () => {
      active = false
    }
  }, [rawOrders, queryClient])

  const handleDeleteRows = () => {
    const selectedRows = table.getSelectedRowModel().rows
    const updatedData = data.filter(
      (item) =>
        !selectedRows.some((row) => row.original.order_code === item.order_code)
    )
    setData(updatedData)
    table.resetRowSelection()
  }

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    state: {
      sorting,
      pagination,
      columnFilters,
      columnVisibility
    }
  })

  // Get unique status values
  const uniqueStatusValues = useMemo(() => {
    const statusColumn = table.getColumn('status')

    if (!statusColumn) return []

    const values = Array.from(statusColumn.getFacetedUniqueValues().keys())

    return values.sort()
  }, [data])

  // Get counts for each status
  const statusCounts = useMemo(() => {
    const statusColumn = table.getColumn('status')
    if (!statusColumn) return new Map()
    return statusColumn.getFacetedUniqueValues()
  }, [data])

  const selectedStatuses = useMemo(() => {
    const filterValue = table
      .getColumn('status')
      ?.getFilterValue() as OrderStatus
    return filterValue ?? []
  }, [data])

  const handleStatusChange = (checked: CheckedState, value: OrderStatus) => {
    const filterValue = table
      .getColumn('status')
      ?.getFilterValue() as OrderStatus
    const newFilterValue = filterValue ? [...filterValue] : []

    if (checked) {
      newFilterValue.push(value)
    } else {
      const index = newFilterValue.indexOf(value)
      if (index > -1) {
        newFilterValue.splice(index, 1)
      }
    }

    table
      .getColumn('status')
      ?.setFilterValue(newFilterValue.length ? newFilterValue : undefined)
  }

  return (
    <div className='space-y-4'>
      {/* Filters */}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-3'>
          {/* Filter by orderId */}
          <div className='relative'>
            <Input
              id={`${id}-input`}
              ref={inputRef}
              className={cn(
                'peer min-w-60 ps-9',
                Boolean(table.getColumn('orderCode')?.getFilterValue()) &&
                  'pe-9'
              )}
              value={
                (table.getColumn('orderCode')?.getFilterValue() as string) ?? ''
              }
              onChange={(e) =>
                table.getColumn('orderCode')?.setFilterValue(e.target.value)
              }
              placeholder='Lọc theo mã đơn hàng...'
              type='text'
              aria-label='Lọc theo mã đơn hàng'
            />
            <div className='text-muted-foreground/80 pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3 peer-disabled:opacity-50'>
              <ListFilterIcon size={16} aria-hidden='true' />
            </div>
            {Boolean(table.getColumn('orderCode')?.getFilterValue()) && (
              <button
                className='text-muted-foreground/80 hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-md transition-[color,box-shadow] outline-none focus:z-10 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'
                aria-label='Clear filter'
                onClick={() => {
                  table.getColumn('orderCode')?.setFilterValue('')
                  if (inputRef.current) {
                    inputRef.current.focus()
                  }
                }}
              >
                <CircleXIcon size={16} aria-hidden='true' />
              </button>
            )}
          </div>
          {/* Filter by status */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant='outline'>
                <FilterIcon
                  className='-ms-1 opacity-60'
                  size={16}
                  aria-hidden='true'
                />
                Trạng thái
                {selectedStatuses.length > 0 && (
                  <span className='bg-background text-muted-foreground/70 -me-1 inline-flex h-5 max-h-full items-center rounded border px-1 font-[inherit] text-[0.625rem] font-medium'>
                    {selectedStatuses.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className='w-auto min-w-36 p-3' align='start'>
              <div className='space-y-3'>
                <div className='text-muted-foreground text-xs font-medium'>
                  Bộ lọc
                </div>
                <div className='space-y-3'>
                  {uniqueStatusValues.map((value, i) => (
                    <div key={value} className='flex items-center gap-2'>
                      <Checkbox
                        id={`${id}-${i}`}
                        checked={selectedStatuses.includes(value)}
                        onCheckedChange={(checked) =>
                          handleStatusChange(checked, value)
                        }
                      />
                      <Label
                        htmlFor={`${id}-${i}`}
                        className='flex grow justify-between gap-2 font-normal'
                      >
                        {value}{' '}
                        <span className='text-muted-foreground ms-2 text-xs'>
                          {statusCounts.get(value)}
                        </span>
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          {/* Toggle columns visibility */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline'>
                <Columns3Icon
                  className='-ms-1 opacity-60'
                  size={16}
                  aria-hidden='true'
                />
                Hiển thị
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuLabel>Hiển thị cột</DropdownMenuLabel>
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) =>
                        column.toggleVisibility(!!value)
                      }
                      onSelect={(event) => event.preventDefault()}
                    >
                      {/* Header may be string or function, set from above columns */}
                      {typeof column.columnDef.header === 'function'
                        ? flexRender(column.columnDef.header, {
                            table,
                            column
                          } as HeaderContext<Order, unknown>)
                        : column.columnDef.header}
                    </DropdownMenuCheckboxItem>
                  )
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className='flex items-center gap-3'>
          {/* Delete button */}
          {table.getSelectedRowModel().rows.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className='ml-auto' variant='outline'>
                  <TrashIcon
                    className='-ms-1 opacity-60'
                    size={16}
                    aria-hidden='true'
                  />
                  Delete
                  <span className='bg-background text-muted-foreground/70 -me-1 inline-flex h-5 max-h-full items-center rounded border px-1 font-[inherit] text-[0.625rem] font-medium'>
                    {table.getSelectedRowModel().rows.length}
                  </span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <div className='flex flex-col gap-2 max-sm:items-center sm:flex-row sm:gap-4'>
                  <div
                    className='flex size-9 shrink-0 items-center justify-center rounded-full border'
                    aria-hidden='true'
                  >
                    <CircleAlertIcon className='opacity-80' size={16} />
                  </div>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Are you absolutely sure?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete{' '}
                      {table.getSelectedRowModel().rows.length} selected{' '}
                      {table.getSelectedRowModel().rows.length === 1
                        ? 'row'
                        : 'rows'}
                      .
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteRows}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Table */}
      <div className='bg-background overflow-hidden rounded-md border'>
        <Table className='table-fixed'>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className='hover:bg-transparent'>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      // style={{ width: `${header.getSize()}px` }}
                      className='h-11'
                      {...{
                        colSpan: header.colSpan,
                        style: {
                          width: header.getSize()
                        }
                      }}
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <div
                          className={cn(
                            header.column.getCanSort() &&
                              'flex h-full cursor-pointer items-center justify-between gap-2 select-none'
                          )}
                          onClick={header.column.getToggleSortingHandler()}
                          onKeyDown={(e) => {
                            // Enhanced keyboard handling for sorting
                            if (
                              header.column.getCanSort() &&
                              (e.key === 'Enter' || e.key === ' ')
                            ) {
                              e.preventDefault()
                              header.column.getToggleSortingHandler()?.(e)
                            }
                          }}
                          tabIndex={header.column.getCanSort() ? 0 : undefined}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {{
                            asc: (
                              <ChevronUpIcon
                                className='shrink-0 opacity-60'
                                size={16}
                                aria-hidden='true'
                              />
                            ),
                            desc: (
                              <ChevronDownIcon
                                className='shrink-0 opacity-60'
                                size={16}
                                aria-hidden='true'
                              />
                            )
                          }[header.column.getIsSorted() as 'asc' | 'desc'] ??
                            null}
                        </div>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className='last:py-0'>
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
                  Không có dữ liệu.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className='flex items-center justify-between gap-8'>
        {/* Results per page */}
        <div className='flex items-center gap-3'>
          <Label htmlFor={id} className='max-sm:sr-only'>
            Số dòng / trang
          </Label>
          <Select
            value={table.getState().pagination.pageSize.toString()}
            onValueChange={(value) => {
              table.setPageSize(Number(value))
            }}
          >
            <SelectTrigger id={id} className='w-fit whitespace-nowrap'>
              <SelectValue placeholder='Select number of results' />
            </SelectTrigger>
            <SelectContent className='[&_*[role=option]]:ps-2 [&_*[role=option]]:pe-8 [&_*[role=option]>span]:start-auto [&_*[role=option]>span]:end-2'>
              {[5, 10, 25, 50].map((pageSize) => (
                <SelectItem key={pageSize} value={pageSize.toString()}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {/* Page number information */}
        <div className='text-muted-foreground flex grow justify-end text-sm whitespace-nowrap'>
          <p
            className='text-muted-foreground text-sm whitespace-nowrap'
            aria-live='polite'
          >
            <span className='text-foreground'>
              {table.getState().pagination.pageIndex *
                table.getState().pagination.pageSize +
                1}
              -
              {Math.min(
                Math.max(
                  table.getState().pagination.pageIndex *
                    table.getState().pagination.pageSize +
                    table.getState().pagination.pageSize,
                  0
                ),
                table.getRowCount()
              )}
            </span>{' '}
            của{' '}
            <span className='text-foreground'>
              {table.getRowCount().toString()}
            </span>
          </p>
        </div>

        {/* Pagination buttons */}
        <div>
          <Pagination>
            <PaginationContent>
              {/* First page button */}
              <PaginationItem>
                <Button
                  size='icon'
                  variant='outline'
                  className='disabled:pointer-events-none disabled:opacity-50'
                  onClick={() => table.firstPage()}
                  disabled={!table.getCanPreviousPage()}
                  aria-label='Go to first page'
                >
                  <ChevronFirstIcon size={16} aria-hidden='true' />
                </Button>
              </PaginationItem>
              {/* Previous page button */}
              <PaginationItem>
                <Button
                  size='icon'
                  variant='outline'
                  className='disabled:pointer-events-none disabled:opacity-50'
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  aria-label='Go to previous page'
                >
                  <ChevronLeftIcon size={16} aria-hidden='true' />
                </Button>
              </PaginationItem>
              {/* Next page button */}
              <PaginationItem>
                <Button
                  size='icon'
                  variant='outline'
                  className='disabled:pointer-events-none disabled:opacity-50'
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  aria-label='Go to next page'
                >
                  <ChevronRightIcon size={16} aria-hidden='true' />
                </Button>
              </PaginationItem>
              {/* Last page button */}
              <PaginationItem>
                <Button
                  size='icon'
                  variant='outline'
                  className='disabled:pointer-events-none disabled:opacity-50'
                  onClick={() => table.lastPage()}
                  disabled={!table.getCanNextPage()}
                  aria-label='Go to last page'
                >
                  <ChevronLastIcon size={16} aria-hidden='true' />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  )
}

function RowActions({ orderCode }: { orderCode: string }) {
  return (
    <div className='flex justify-center'>
      <Link
        href={`/checkout/complete?order=${encodeURIComponent(orderCode)}`}
        title='Xem chi tiết đơn hàng'
      >
        <Button
          size='icon'
          variant='ghost'
          className='shadow-none'
          aria-label='Xem chi tiết đơn hàng'
        >
          <EllipsisIcon size={16} aria-hidden='true' />
        </Button>
      </Link>
    </div>
  )
}
