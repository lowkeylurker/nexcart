'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/Sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/Tooltip'
import { useCartDrawer } from '@/hooks/useCartDrawer'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

/**
 * CartDrawer Component
 * Pure presentation component - all logic in useCartDrawer hook
 */
export default function CartDrawer() {
  const router = useRouter()
  const { isOpen, close, cartItems, itemCount, isLoading } = useCartDrawer()

  const handleViewCart = () => {
    close()
    router.push('/cart')
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && close()}>
      <SheetContent side='right' className='gap-0'>
        <SheetHeader className='border-rule border-b px-5 py-5 pr-14'>
          <SheetTitle>
            Giỏ hàng của bạn{' '}
            <span className='text-sm text-muted-ink'>({itemCount})</span>
          </SheetTitle>
          <SheetDescription>
            Kiểm tra các sản phẩm trước khi đặt hàng.
          </SheetDescription>
        </SheetHeader>

        <div className='min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4'>
          {isLoading ? (
            <div className='flex items-center justify-center py-8'>
              <span className='text-muted-foreground text-sm'>Đang tải...</span>
            </div>
          ) : cartItems.length === 0 ? (
            <div className='bg-paper-2 rounded-panel px-4 py-8 text-center'>
              <p className='text-ink font-semibold'>Giỏ hàng trống</p>
              <p className='text-muted-ink mt-1 text-sm'>Các sản phẩm bạn thêm sẽ hiện ở đây.</p>
            </div>
          ) : (
            cartItems.map(({ product_variant, quantity }, index) => (
              <CartDrawerItem
                key={index}
                productVariant={product_variant}
                quantity={quantity}
              />
            ))
          )}
        </div>

        <SheetFooter className='border-rule border-t px-5'>
          <SheetClose asChild>
            <Button
              className='w-full'
              size='lg'
              onClick={handleViewCart}
            >
              Xem giỏ hàng
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// -----------------------------
// Sub-components
// -----------------------------
interface CartDrawerItemProps {
  productVariant: {
    id: number
    name: string
    price: number
    image_url?: string | null
  }
  quantity: number
}

function CartDrawerItem({ productVariant, quantity }: CartDrawerItemProps) {
  return (
    <div className='bg-paper-2 rounded-panel flex items-center gap-3 p-3'>
      <Image
        src={productVariant.image_url || DEFAULT_IMAGE_URL}
        alt={productVariant.name}
        width={40}
        height={40}
        className='rounded-control size-12 shrink-0 object-cover'
      />
      <div className='flex min-w-0 flex-col gap-1'>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='text-mainColor2-800 line-clamp-1 text-sm leading-none'>
                {productVariant.name}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{productVariant.name}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <p className='mb-0.5 line-clamp-1 text-xs text-muted-ink'>
          Loại: {productVariant.name}
        </p>
        <div className='flex flex-col lg:flex-row lg:items-center lg:gap-4'>
          <Badge className='bg-mainColor2-800/90'>{quantity} sản phẩm</Badge>
          <span className='text-muted-foreground text-[0.8rem]'>
            x {productVariant.price.toLocaleString('vi-VN')}
            <sup>đ</sup>
          </span>
        </div>
      </div>
    </div>
  )
}
