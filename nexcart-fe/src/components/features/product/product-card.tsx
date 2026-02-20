'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BsHandbag } from 'react-icons/bs'
import { IoMdAdd } from 'react-icons/io'
import { MdAddShoppingCart } from 'react-icons/md'
import { RiSubtractFill } from 'react-icons/ri'
import { toast } from 'sonner'

import ChooseProductVariant from '@/app/(buyer)/product/[slug]/choose-product-variant'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer'
import { Ratings } from '@/components/ui/ratings'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useVariantHandling } from '@/contexts/variant-handling-context'
import { useCart } from '@/hooks/useCart'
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
      return
    }

    if (!productVariantId) {
      toast.error('Bạn chưa chọn loại sản phẩm!', { position: 'top-right' })
      return
    }

    sessionStorage.setItem(
      'order_items',
      JSON.stringify([
        {
          product_variant_id: productVariantId,
          quantity
        }
      ])
    )
    sessionStorage.setItem('buy_now', JSON.stringify(true))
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
    if (product) {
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
        'overflow-hidden transition-shadow',
        loading
          ? 'border-none shadow-none'
          : 'border-border/40 cursor-pointer shadow-sm hover:shadow-md'
      )}
    >
      <CardContent
        className='p-0'
        onClick={() => router.push(`/product/${product?.slug}`)}
      >
        {loading ? (
          <Skeleton className='aspect-square w-full' />
        ) : (
          <Image
            src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
            height={300}
            width={300}
            alt={product?.name || 'Product image'}
            className='aspect-square w-full object-cover'
          />
        )}
      </CardContent>

      <CardHeader
        className='p-4'
        onClick={() => router.push(`/product/${product?.slug}`)}
      >
        {loading ? (
          <Skeleton className='h-8 w-full' />
        ) : (
          <CardTitle className='line-clamp-2 min-h-10 text-sm leading-tight font-medium'>
            {product?.name}
          </CardTitle>
        )}

        {loading ? (
          <Skeleton className='h-10' />
        ) : (
          <CardDescription className='space-y-2'>
            <div className='text-destructive text-lg font-bold'>
              {averagePrice.toLocaleString()}
              <sup>đ</sup>
            </div>
            <div className='text-muted-foreground flex items-center justify-between text-xs'>
              <div className='flex items-center gap-1.5'>
                <span>{product?.rating || '0'}</span>
                <Ratings
                  rating={product?.rating || 0}
                  variant='yellow'
                  size={14}
                />
              </div>
              <span>Đã bán: {product?.sold || 0}</span>
            </div>
          </CardDescription>
        )}
      </CardHeader>

      {!loading && <Separator />}

      {loading ? (
        <Skeleton className='h-4 py-2 pl-4' />
      ) : (
        <Drawer onAnimationEnd={(open) => handleCloseDrawer(open)}>
          <DrawerTrigger asChild>
            <CardFooter className='grid cursor-pointer grid-cols-2 p-0 text-center text-sm'>
              <div
                className='text-muted-foreground hover:bg-primary hover:text-primary-foreground flex items-center justify-center border-r p-3 transition-colors'
                onClick={() => setIsAddToCart(true)}
              >
                <MdAddShoppingCart className='h-5 w-5' />
              </div>

              <div className='text-muted-foreground hover:bg-primary hover:text-primary-foreground flex items-center justify-center p-3 transition-colors'>
                <BsHandbag className='h-5 w-5' />
              </div>
            </CardFooter>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Loại sản phẩm</DrawerTitle>
              <DrawerDescription>
                Chọn loại sản phẩm trước khi mua hoặc thêm vào giỏ hàng.
              </DrawerDescription>
            </DrawerHeader>

            <div className='p-4'>
              <div className='mb-6 flex items-center gap-6'>
                <div className='h-28 w-28 shrink-0 overflow-hidden rounded-lg border'>
                  <Image
                    width={112}
                    height={112}
                    src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
                    alt={product?.name || 'Product image'}
                    className='aspect-square w-full object-contain'
                  />
                </div>
                <div className='flex flex-col gap-2'>
                  <div className='line-clamp-2 text-sm font-medium'>
                    {product?.name}
                  </div>
                  <div className='text-destructive text-2xl font-bold'>
                    {(
                      product?.product_variants.find(
                        (pv) => pv.id === productVariantId
                      )?.price || averagePrice
                    )?.toLocaleString()}
                    <sup>đ</sup>
                  </div>
                  <div className='flex flex-wrap items-center gap-4'>
                    <div className='flex items-center justify-between rounded-lg border p-1'>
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
                        className='w-12 border-none text-center text-sm font-semibold outline-none'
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

                    <div className='text-muted-foreground text-sm'>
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
      )}
    </Card>
  )
}
