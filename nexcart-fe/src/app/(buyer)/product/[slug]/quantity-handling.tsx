'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { IoMdAdd } from 'react-icons/io'
import { IoBagCheckOutline } from 'react-icons/io5'
import { MdAddShoppingCart } from 'react-icons/md'
import { RiSubtractFill } from 'react-icons/ri'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Ratings } from '@/components/ui/ratings'
import { Separator } from '@/components/ui/separator'
import { useOrder } from '@/contexts/order-context'
import { useReview } from '@/contexts/review-context'
import { useVariantHandling } from '@/contexts/variant-handling-context'
import { useCart } from '@/hooks/useCart'
import { useAuth } from '@/providers/AuthProvider'
import { Product } from '@/types/entities/product'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

import ReviewRate from './_components/review-rate'

export default function QuantityHandling({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1)
  const { productVariantId, productEndPrice, discount } = useVariantHandling()
  const { isSignedIn } = useAuth()
  const { addProductToCart, isUpdating } = useCart()
  const { setCheckoutDraft } = useOrder()

  const router = useRouter()

  const { ratingAverage, setRatingAverage, totalReviews, reviews } = useReview()

  useEffect(() => {
    if (product?.rating) setRatingAverage(product.rating)
  }, [product, setRatingAverage])

  const selectedVariant = useMemo(() => {
    return (
      product.product_variants.find((pv) => pv.id === productVariantId) ||
      product.product_variants[0]
    )
  }, [product, productVariantId])

  const availableStock = useMemo(() => {
    if (!selectedVariant) return 0
    return (
      selectedVariant.stock ??
      selectedVariant.shop_product_variants?.reduce(
        (sum, item) => sum + item.stock_quantity,
        0
      ) ??
      0
    )
  }, [selectedVariant])

  useEffect(() => {
    if (availableStock > 0 && quantity > availableStock) {
      setQuantity(availableStock)
    } else if (quantity < 1) {
      setQuantity(1)
    }
  }, [availableStock, quantity])

  const unitEffectivePrice = Math.max(
    0,
    Math.round(productEndPrice * (1 - discount / 100))
  )

  const handleAddToCart = () => {
    if (!selectedVariant) {
      toast.error('Bạn chưa chọn phiên bản sản phẩm!', {
        position: 'top-right'
      })
      return
    }

    if (availableStock <= 0) {
      toast.error('Sản phẩm hiện đã hết hàng!')
      return
    }

    addProductToCart(product, selectedVariant.id, quantity)
  }

  const handleBuyNow = () => {
    if (!isSignedIn) {
      toast.info('Vui lòng đăng nhập để tiến hành đặt hàng!')
      router.push(`/sign-in?redirect_url=/product/${product.slug}`)
      return
    }

    if (!selectedVariant) {
      toast.error('Bạn chưa chọn phiên bản sản phẩm!')
      return
    }

    if (availableStock <= 0) {
      toast.error('Sản phẩm hiện đã hết hàng!')
      return
    }

    setCheckoutDraft({
      mode: 'direct',
      items: [
        {
          productId: String(product.id),
          productVariantId: selectedVariant.id,
          sku: selectedVariant.sku,
          productName: product.name,
          variantName: selectedVariant.name,
          productSlug: product.slug,
          imageUrl:
            selectedVariant.image_url ||
            product.thumbnail_url ||
            DEFAULT_IMAGE_URL,
          unitPrice: unitEffectivePrice,
          quantity,
          stock: availableStock
        }
      ]
    })

    router.push('/checkout')
  }

  const isOutOfStock = availableStock <= 0

  return (
    <div className='sticky top-28 left-0 h-fit space-y-6'>
      <div className='border-ink bg-paper-2 rounded-[4px] border p-5'>
        <div className='font-display-sport text-ink border-ink mb-3 border-b-2 pb-2 text-xl'>
          Đặt mua sản phẩm
        </div>

        <div className='mb-2 flex items-center justify-between gap-2 text-sm'>
          <span className='text-muted-ink'>Sản phẩm:</span>
          <span className='text-ink line-clamp-1 text-right font-medium'>
            {product?.name}
          </span>
        </div>

        {selectedVariant && (
          <div className='mb-2 flex items-center justify-between gap-2 text-sm'>
            <span className='text-muted-ink'>Phiên bản:</span>
            <span className='font-mono-spec text-ink text-right'>
              {selectedVariant.name}
            </span>
          </div>
        )}

        <div className='flex items-center justify-between text-sm'>
          <span className='text-muted-ink'>Tồn kho khả dụng:</span>
          <span
            className={`font-mono-spec font-medium ${
              isOutOfStock ? 'text-destructive' : 'text-ink'
            }`}
          >
            {isOutOfStock ? 'Hết hàng' : `${availableStock} sản phẩm`}
          </span>
        </div>

        <Separator className='bg-rule my-4' />

        <div className='flex items-center justify-between gap-3'>
          <span className='text-ink text-sm font-semibold'>Số lượng</span>
          <div className='border-rule bg-paper flex items-center rounded-[4px] border p-0.5'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='h-8 w-8'
              disabled={quantity <= 1 || isOutOfStock}
              onClick={() => setQuantity((q) => (q > 1 ? q - 1 : 1))}
            >
              <RiSubtractFill className='h-4 w-4' />
            </Button>
            <input
              value={quantity}
              readOnly
              className='font-mono-spec text-ink w-12 border-none bg-transparent text-center text-sm font-semibold outline-none'
            />
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='h-8 w-8'
              disabled={isOutOfStock || quantity >= availableStock}
              onClick={() =>
                setQuantity((q) => (q < availableStock ? q + 1 : availableStock))
              }
            >
              <IoMdAdd className='h-4 w-4' />
            </Button>
          </div>
        </div>

        <div className='my-5 flex items-baseline justify-between'>
          <span className='text-muted-ink text-sm'>Tạm tính</span>
          <span className='font-mono-spec text-ink text-2xl font-semibold'>
            {(unitEffectivePrice * quantity).toLocaleString('vi-VN')}đ
          </span>
        </div>

        <div className='mt-4 flex flex-col gap-2.5'>
          <Button
            className='font-display-sport w-full py-5 text-base'
            disabled={isOutOfStock || !selectedVariant}
            onClick={handleBuyNow}
          >
            <IoBagCheckOutline className='mr-2 h-5 w-5' /> Mua ngay
          </Button>
          <Button
            className='border-ink text-ink hover:bg-ink hover:text-paper w-full border'
            disabled={isOutOfStock || !selectedVariant || isUpdating}
            onClick={handleAddToCart}
            variant='outline'
          >
            <MdAddShoppingCart className='mr-2 h-5 w-5' />
            Thêm vào giỏ hàng
          </Button>
        </div>
      </div>

      <div className='border-rule bg-paper rounded-[4px] border p-5'>
        <div className='font-display-sport text-ink mb-2 text-lg'>Đánh giá</div>
        <div className='my-3'>
          <div className='mt-2 flex items-center gap-4'>
            <span className='font-mono-spec text-3xl font-semibold'>
              {ratingAverage || 0}
            </span>
            <Ratings rating={ratingAverage || 0} variant='yellow' size={28} />
          </div>
          <span className='text-muted-ink text-xs'>
            {totalReviews} đánh giá
          </span>
        </div>

        <ReviewRate reviews={reviews} />
      </div>
    </div>
  )
}
