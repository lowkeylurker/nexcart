'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip'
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
      <SheetContent side='right'>
        <SheetHeader className='my-2'>
          <SheetTitle>
            Giỏ hàng của bạn{' '}
            <span className='text-sm text-gray-700'>({itemCount})</span>
          </SheetTitle>
          <SheetDescription className='!m-0'>
            Sơ lược các sản phẩm trong giỏ hàng.
          </SheetDescription>
        </SheetHeader>

        <div className='max-h-[89%] space-y-6 overflow-auto p-4'>
          {isLoading ? (
            <div className='flex items-center justify-center py-8'>
              <span className='text-muted-foreground text-sm'>Đang tải...</span>
            </div>
          ) : cartItems.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-8'>
              <span className='text-muted-foreground text-sm'>
                Giỏ hàng trống
              </span>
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

        <SheetFooter>
          <SheetClose asChild>
            <Button
              className='bg-mainColor2-800/90 hover:bg-mainColor2-800 w-full hover:drop-shadow-lg'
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
    <div className='flex items-center gap-2'>
      <Image
        src={productVariant.image_url || DEFAULT_IMAGE_URL}
        alt={productVariant.name}
        width={40}
        height={40}
        className='size-10 rounded-md'
      />
      <div className='flex flex-col gap-1'>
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
        <p className='mb-0.5 line-clamp-1 text-xs text-gray-400'>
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
