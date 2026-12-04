'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BsHandbag } from 'react-icons/bs'
import { IoMdAdd } from 'react-icons/io'
import { MdAddShoppingCart } from 'react-icons/md'
import { RiSubtractFill } from 'react-icons/ri'
import { toast } from 'sonner'

import ChooseProductVariant from '@/app/(buyer)/product/[slug]/ChooseProductVariant'
import { Button } from '@/components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/Card'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/Drawer'
import { Ratings } from '@/components/ui/Ratings'
import { Skeleton } from '@/components/ui/Skeleton'
import { useOrder } from '@/contexts/OrderProvider'
import { useVariantHandling } from '@/contexts/VariantHandlingProvider'
import { useCart } from '@/hooks/useCart'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/AuthProvider'
import { ProductListItem } from '@/types/entities/product'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export interface ProductCardPropTypes {
  product: ProductListItem | null
  loading: boolean
  key?: number | string
}

export default function ClientProductCard({
  product,
  loading
}: ProductCardPropTypes) {
  const router = useRouter()
  const { isSignedIn } = useAuth()
  const { addProductToCart } = useCart()
  const { setCheckoutDraft } = useOrder()

  const { productVariantId } = useVariantHandling()
  const [quantity, setQuantity] = useState<number>(1)
  const [isAddToCart, setIsAddToCart] = useState(false)
  const [averagePrice, setAveragePrice] = useState(0)
  const [totalStockQuantity, setTotalStockQuantity] = useState(0)

  const handleAddToCart = () => {
    if (!productVariantId) {
      toast.error('Bạn chưa chọn loại sản phẩm!', { position: 'top-right' })
      return
    }

    if (!product) return

    addProductToCart(product, productVariantId, quantity)
  }

  const handleCheckout = () => {
    if (!isSignedIn) {
      toast.error('Bạn phải đăng nhập để có thể thực hiện thanh toán!', {
        position: 'top-right'
      })
      router.push(`/sign-in?redirect_url=/product/${product?.slug || ''}`)
      return
    }

    if (!product || !productVariantId) {
      toast.error('Bạn chưa chọn loại sản phẩm!', { position: 'top-right' })
      return
    }

    const selectedVariant =
      product.product_variants.find((pv) => pv.id === productVariantId) ||
      product.product_variants[0]
    if (!selectedVariant) return

    const unitPrice = Math.max(
      0,
      Math.round(
        selectedVariant.price * (1 - (selectedVariant.discount || 0) / 100)
      )
    )
    const stock =
      selectedVariant.stock ??
      selectedVariant.shop_product_variants?.reduce(
        (sum, s) => sum + s.stock_quantity,
        0
      ) ??
      0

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
          unitPrice,
          quantity,
          stock
        }
      ]
    })
    router.push('/checkout')
  }

  const handleChooseProductVariant = () => {
    if (isAddToCart) {
      handleAddToCart()
    } else {
      handleCheckout()
    }
  }

  const handleCloseDrawer = (open: boolean) => {
    if (!open) {
      setQuantity(1)
      setIsAddToCart(false)
    }
  }

  useEffect(() => {
    if (product?.product_variants.length) {
      setAveragePrice(
        Math.ceil(
          product.product_variants.reduce((sum, pv) => sum + pv.price, 0) /
            product.product_variants.length
        )
      )
    }
  }, [product])

  useEffect(() => {
    if (product && productVariantId) {
      setTotalStockQuantity(
        product.product_variants
          .find((pv) => pv.id === productVariantId)
          ?.shop_product_variants.reduce(
            (sum, item) => sum + item.stock_quantity,
            0
          ) as number
      )
    }
  }, [productVariantId, product])

  return (
    <Card
      className={cn(
        'bg-paper overflow-hidden transition-colors',
        loading
          ? 'border-rule/60'
          : 'border-rule hover:border-rule-2'
      )}
    >
      <CardContent
        className='bg-paper-2 border-rule border-b p-0'
      >
        {loading ? (
          <Skeleton className='bg-paper-2 aspect-square w-full' />
        ) : product ? (
          <Link href={`/product/${product.slug}`} className='block focus-visible:outline-offset-[-3px]'>
            <Image
              src={product.thumbnail_url || DEFAULT_IMAGE_URL}
              height={300}
              width={300}
              alt={product.name}
              className='aspect-square w-full object-cover'
            />
          </Link>
        ) : null}
      </CardContent>

      <CardHeader className='space-y-1 p-3 sm:p-4'>
        {loading ? (
          <Skeleton className='bg-paper-2 h-8 w-full' />
        ) : (
          <CardTitle className='text-ink line-clamp-2 min-h-10 text-sm leading-snug font-semibold tracking-normal'>
            {product && (
              <Link
                href={`/product/${product.slug}`}
                className='underline-offset-4 hover:underline'
              >
                {product.name}
              </Link>
            )}
          </CardTitle>
        )}

        {loading ? (
          <Skeleton className='bg-paper-2 h-10' />
        ) : (
          <CardDescription className='space-y-2'>
            <div className='font-mono-spec text-ink text-base font-semibold'>
              {product?.product_variants.length
                ? `${averagePrice.toLocaleString('vi-VN')}đ`
                : 'Giá chưa công bố'}
            </div>
            <div className='text-muted-ink flex flex-wrap items-center justify-between gap-1 text-xs'>
              <div className='flex items-center gap-1.5'>
                <span className='font-mono-spec'>{product?.rating || '0'}</span>
                <Ratings
                  rating={product?.rating || 0}
                  variant='yellow'
                  size={11}
                />
              </div>
              <span className='font-mono-spec'>
                Đã bán {product?.sold || 0}
              </span>
            </div>
          </CardDescription>
        )}
      </CardHeader>

      {loading ? (
        <Skeleton className='bg-paper-2 mx-4 mb-3 h-7' />
      ) : product?.product_variants.length ? (
        <Drawer onAnimationEnd={(open) => handleCloseDrawer(open)}>
          <DrawerTrigger asChild>
            <CardFooter className='mt-auto grid grid-cols-2 gap-2 px-2 pb-2 sm:px-3 sm:pb-3'>
              <button
                type='button'
                className='bg-signal text-accent-ink hover:bg-signal/75 rounded-control flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-xs font-medium transition-colors sm:flex-row'
                onClick={() => setIsAddToCart(true)}
                aria-label='Thêm vào giỏ hàng'
              >
                <MdAddShoppingCart className='h-4 w-4' />
                <span>Thêm giỏ</span>
              </button>

              <button
                type='button'
                className='border-rule hover:bg-paper-2 rounded-control flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 border px-1 text-xs font-medium transition-colors sm:flex-row'
                aria-label='Mua ngay'
              >
                <BsHandbag className='h-4 w-4' />
                <span>Mua ngay</span>
              </button>
            </CardFooter>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Loại sản phẩm</DrawerTitle>
              <DrawerDescription>
                Chọn phiên bản sản phẩm trước khi mua hoặc thêm vào giỏ hàng.
              </DrawerDescription>
            </DrawerHeader>

            <div className='p-4'>
              <div className='mb-6 flex items-center gap-6'>
                <div className='border-rule bg-paper-2 h-28 w-28 shrink-0 overflow-hidden rounded-control border'>
                  <Image
                    width={112}
                    height={112}
                    src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
                    alt={product?.name || 'Product image'}
                    className='aspect-square w-full object-contain'
                  />
                </div>
                <div className='flex flex-col gap-2'>
                  <div className='text-ink line-clamp-2 text-sm font-semibold'>
                    {product?.name}
                  </div>
                  <div className='font-mono-spec text-ink text-2xl font-medium'>
                    {(
                      product?.product_variants.find(
                        (pv) => pv.id === productVariantId
                      )?.price || averagePrice
                    )?.toLocaleString('vi-VN')}
                    đ
                  </div>
                  <div className='flex flex-wrap items-center gap-4'>
                    <div className='border-rule flex items-center justify-between rounded-control border p-1'>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8'
                        onClick={() =>
                          setQuantity(quantity > 1 ? quantity - 1 : 1)
                        }
                      >
                        <RiSubtractFill className='h-4 w-4' />
                      </Button>
                      <input
                        value={quantity}
                        onChange={(e) => {
                          setQuantity(parseInt(e.target.value))
                        }}
                        readOnly
                        className='font-mono-spec w-12 border-none text-center text-sm font-medium outline-none'
                      />
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8'
                        onClick={() =>
                          setQuantity(
                            Math.min(quantity + 1, totalStockQuantity)
                          )
                        }
                      >
                        <IoMdAdd className='h-4 w-4' />
                      </Button>
                    </div>

                    <div className='text-muted-ink font-mono-spec text-sm'>
                      Còn lại:{' '}
                      {totalStockQuantity || '(Chọn loại để hiện số lượng)'}
                    </div>
                  </div>
                </div>
              </div>

              {product && <ChooseProductVariant product={product} />}
            </div>

            <DrawerFooter>
              <DrawerClose asChild>
                <Button onClick={handleChooseProductVariant}>Xác nhận</Button>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ) : product ? (
        <CardFooter className='mt-auto pb-3'>
          <span className='text-muted-ink text-xs font-medium'>Hết hàng</span>
        </CardFooter>
      ) : null}
    </Card>
  )
}
