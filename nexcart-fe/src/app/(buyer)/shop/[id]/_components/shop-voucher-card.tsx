'use client'

import { Copy, Ticket } from 'lucide-react'
import { useState } from 'react'

import { ShopCoupon } from '@/features/shop/shop.service'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ShopVoucherCardProps {
  coupon: ShopCoupon
  onClaim?: (coupon: ShopCoupon) => void
  className?: string
}

export function ShopVoucherCard({
  coupon,
  onClaim,
  className
}: ShopVoucherCardProps) {
  const [isClaimed, setIsClaimed] = useState(false)
  const [copied, setCopied] = useState(false)

  const isExpired = new Date(coupon.endDate) < new Date()
  const isOutOfStock = coupon.usedCount >= coupon.usageLimit

  const discountDisplay =
    coupon.discountType === 'PERCENTAGE'
      ? `${coupon.discountValue}%`
      : `${coupon.discountValue.toLocaleString()}đ`

  const handleClaim = () => {
    if (isClaimed || isExpired || isOutOfStock) return
    setIsClaimed(true)
    onClaim?.(coupon)
  }

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(coupon.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className={cn(
        'relative flex h-28 max-w-[320px] min-w-[280px] overflow-hidden rounded-lg border bg-gradient-to-r from-red-50 to-red-100 shadow-sm dark:from-red-900/20 dark:to-red-800/20',
        isExpired || isOutOfStock ? 'opacity-60' : '',
        className
      )}
    >
      {/* Left decorative section */}
      <div className='flex w-24 flex-col items-center justify-center bg-gradient-to-b from-red-500 to-red-600 px-3 text-white'>
        <Ticket className='mb-1 h-6 w-6' />
        <span className='text-xs font-medium'>GIẢM</span>
        <span className='text-xl font-bold'>{discountDisplay}</span>
      </div>

      {/* Decorative circles for ticket effect */}
      <div className='dark:bg-background absolute top-[-8px] left-[88px] h-4 w-4 rounded-full bg-white' />
      <div className='dark:bg-background absolute bottom-[-8px] left-[88px] h-4 w-4 rounded-full bg-white' />

      {/* Content section */}
      <div className='flex flex-1 flex-col justify-between p-3'>
        <div>
          <p className='line-clamp-2 text-sm font-semibold text-gray-800 dark:text-gray-200'>
            {coupon.description || `Giảm ${discountDisplay} cho đơn hàng`}
          </p>
          {coupon.minOrderValue > 0 && (
            <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
              Đơn tối thiểu {coupon.minOrderValue.toLocaleString()}đ
            </p>
          )}
          {coupon.maxDiscount && (
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Giảm tối đa {coupon.maxDiscount.toLocaleString()}đ
            </p>
          )}
        </div>

        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1'>
            <span className='rounded bg-gray-200 px-1.5 py-0.5 font-mono text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300'>
              {coupon.code}
            </span>
            <button
              onClick={handleCopyCode}
              className='rounded p-1 transition-colors hover:bg-gray-200 dark:hover:bg-gray-700'
              title='Copy mã'
            >
              <Copy className='h-3 w-3 text-gray-500' />
            </button>
            {copied && <span className='text-xs text-green-600'>Đã copy!</span>}
          </div>

          <Button
            size='sm'
            variant={isClaimed ? 'outline' : 'default'}
            className={cn(
              'h-7 px-3 text-xs',
              isClaimed
                ? 'border-green-500 text-green-600'
                : 'bg-red-500 text-white hover:bg-red-600'
            )}
            disabled={isExpired || isOutOfStock}
            onClick={handleClaim}
          >
            {isExpired
              ? 'Hết hạn'
              : isOutOfStock
                ? 'Hết lượt'
                : isClaimed
                  ? 'Đã lưu'
                  : 'Lưu'}
          </Button>
        </div>
      </div>

      {/* Expiry badge */}
      {!isExpired && (
        <div className='absolute top-2 right-2'>
          <span className='text-[10px] text-gray-500 dark:text-gray-400'>
            HSD: {new Date(coupon.endDate).toLocaleDateString('vi-VN')}
          </span>
        </div>
      )}
    </div>
  )
}

interface ShopVoucherCarouselProps {
  coupons: ShopCoupon[]
  onClaim?: (coupon: ShopCoupon) => void
}

export function ShopVoucherCarousel({
  coupons,
  onClaim
}: ShopVoucherCarouselProps) {
  if (!coupons || coupons.length === 0) {
    return null
  }

  return (
    <div className='bg-section rounded-xl p-4'>
      <div className='mb-3 flex items-center justify-between'>
        <h3 className='flex items-center gap-2 text-lg font-semibold'>
          <Ticket className='h-5 w-5 text-red-500' />
          Mã giảm giá của shop
        </h3>
        {coupons.length > 3 && (
          <button className='text-mainColor1-600 text-sm hover:underline'>
            Xem tất cả ({coupons.length})
          </button>
        )}
      </div>

      <div className='scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 flex gap-3 overflow-x-auto pb-2'>
        {coupons.slice(0, 5).map((coupon) => (
          <ShopVoucherCard key={coupon.id} coupon={coupon} onClaim={onClaim} />
        ))}
      </div>
    </div>
  )
}
