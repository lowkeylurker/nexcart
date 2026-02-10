/* eslint-disable @typescript-eslint/no-explicit-any */
import { Metadata } from 'next'
import { Plus, Star, Store, UserPlus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { FaStar } from 'react-icons/fa'

import { getProductDetailsApi, getProductsApi } from '@/apis/product.api'
import { ProductCard } from '@/components/features/product'
import {
  ProductViewTracker,
  SimilarProducts
} from '@/components/features/recommendation'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import { Ratings } from '@/components/ui/ratings'
import { Separator } from '@/components/ui/separator'
import { ReviewProvider } from '@/contexts/review-context'
import { VariantHandlingProvider } from '@/contexts/variant-handling-context'
import { DEFAULT_IMAGE_URL, DEFAULT_ITEMS_PER_PAGE } from '@/utils/constants'

import ChooseProductVariant from './choose-product-variant'
import QuantityHandling from './quantity-handling'
import ReviewSection from './review-section'
import ShowAddress from './show-address'

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: any): Promise<Metadata> {
  const awaitParams = await params
  const productSlug = awaitParams.slug
  const product = await getProductDetailsApi(String(productSlug))

  if (!product) {
    return {
      title: 'Sản phẩm không tìm thấy'
    }
  }

  const averagePrice = Math.ceil(
    product.product_variants.reduce((sum, pv) => sum + pv.price, 0) /
      product.product_variants.length
  )

  const formattedPrice = averagePrice.toLocaleString('vi-VN')

  return {
    title: product.name,
    description:
      product.description?.slice(0, 160) ||
      `Mua ${product.name} với giá ${formattedPrice}đ tại NexCart. Giao hàng nhanh, đảm bảo chất lượng.`,
    keywords: [
      product.name,
      product.category?.name || '',
      product.brand?.name || '',
      'mua hàng online'
    ].filter(Boolean),
    openGraph: {
      title: product.name,
      description:
        product.description?.slice(0, 160) ||
        `Mua ${product.name} với giá ${formattedPrice}đ tại NexCart.`,
      images: [
        {
          url: product.thumbnail_url || DEFAULT_IMAGE_URL,
          width: 600,
          height: 600,
          alt: product.name
        }
      ],
      type: 'website',
      siteName: 'NexCart'
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description:
        product.description?.slice(0, 160) ||
        `Mua ${product.name} với giá ${formattedPrice}đ tại NexCart.`,
      images: [product.thumbnail_url || DEFAULT_IMAGE_URL]
    }
  }
}

export default async function ProductDetail({ params }: any) {
  const awaitParams = await params
  const productSlug = awaitParams.slug
  const product = await getProductDetailsApi(String(productSlug))
  const recommendedProducts = (await getProductsApi())?.data

  const averagePrice = product
    ? Math.ceil(
        product.product_variants.reduce((sum, pv) => sum + pv.price, 0) /
          product.product_variants.length
      )
    : 0

  return (
    <div className='dark:bg-background bg-muted/30'>
      <Container className='space-y-8 py-12'>
        {/* Breadcrumb */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href='/'>Trang chủ</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href='/product'>Sản phẩm</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{product?.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <VariantHandlingProvider initialProductEndPrice={averagePrice}>
          <ReviewProvider>
            {/* Main Product Section */}
            <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
              {/* Left Column - Gallery (Sticky) */}
              <div className='lg:col-span-1'>
                <Card className='border-border/40 sticky top-36 shadow-sm'>
                  <CardContent className='p-4'>
                    <div className='overflow-hidden rounded-lg border'>
                      <Image
                        width={400}
                        height={400}
                        src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
                        alt={String(product?.name)}
                        className='aspect-square w-full object-cover'
                      />
                    </div>
                    <div className='mt-4 flex flex-wrap gap-2'>
                      {product.product_variants.map((variant) => (
                        <div key={variant.id}>
                          <Image
                            width={64}
                            height={64}
                            src={variant.image_url || DEFAULT_IMAGE_URL}
                            alt={variant.name}
                            className='hover:ring-primary h-16 w-16 cursor-pointer rounded-lg border object-cover transition-all hover:ring-2'
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Product Info */}
              <div className='space-y-6 lg:col-span-2'>
                {/* Product Basic Info */}
                <Card className='border-border/40 shadow-sm'>
                  <CardContent className='p-6'>
                    <span className='mb-3 inline-flex items-center rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-green-600/20 ring-inset'>
                      Còn hàng!
                    </span>
                    <h1 className='text-foreground text-3xl font-bold tracking-tight'>
                      {product?.name}
                    </h1>

                    <div className='text-muted-foreground mt-3 flex items-center gap-3 text-sm'>
                      <span>{product?.rating || 0}</span>
                      <Ratings rating={product?.rating || 0} variant='yellow' />
                      <Separator orientation='vertical' className='h-4' />
                      <span>Đã bán: {product?.sold || '0'}</span>
                    </div>

                    {product && <ChooseProductVariant product={product} />}
                  </CardContent>
                </Card>

                {/* Seller Info */}
                <Card className='border-border/40 shadow-sm'>
                  <CardContent className='flex flex-wrap items-center gap-6 p-6'>
                    <div className='flex items-center gap-4'>
                      <Image
                        src={product?.seller.user.avatar || DEFAULT_IMAGE_URL}
                        alt='Avatar'
                        width={64}
                        height={64}
                        className='h-16 w-16 rounded-full border object-cover'
                      />
                      <div className='space-y-2'>
                        <h2 className='font-semibold'>
                          {product?.seller.name || 'Chưa có tên'}
                        </h2>
                        <div className='flex flex-wrap items-center gap-2'>
                          <Button variant='outline' size='sm'>
                            <Plus className='mr-1 h-4 w-4' />
                            Theo dõi
                          </Button>
                          <Link href={`/shop/${product?.seller.user.user_id}`}>
                            <Button variant='outline' size='sm'>
                              <Store className='mr-1 h-4 w-4' />
                              Xem shop
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                    <Separator
                      orientation='vertical'
                      className='hidden h-16 lg:block'
                    />
                    <div className='flex-1 space-y-2 text-sm'>
                      <div className='flex items-center gap-2'>
                        <Star className='text-muted-foreground h-4 w-4' />
                        <span className='text-muted-foreground'>Đánh giá:</span>
                        <span className='font-medium'>
                          4.5 / 5{' '}
                          <FaStar
                            className='mr-1 ml-0.5 inline text-yellow-400'
                            size={14}
                          />
                          (5.5tr+)
                        </span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <UserPlus className='text-muted-foreground h-4 w-4' />
                        <span className='text-muted-foreground'>Theo dõi:</span>
                        <span className='font-medium'>510.5k+</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Shipping Info */}
                <Card className='border-border/40 shadow-sm'>
                  <CardContent className='p-6'>
                    <h3 className='mb-3 text-lg font-semibold'>
                      Thông tin vận chuyển
                    </h3>
                    <ShowAddress />
                    <Separator className='my-3' />
                    <div className='text-muted-foreground text-sm'>GHTK</div>
                  </CardContent>
                </Card>

                {/* Product Specifications */}
                <Card className='border-border/40 shadow-sm'>
                  <CardContent className='p-6'>
                    <h3 className='mb-4 text-lg font-semibold'>
                      Thông tin chi tiết
                    </h3>
                    <div className='space-y-3'>
                      {product?.specifications?.map((specification, index) => (
                        <div key={index}>
                          <div className='flex items-center justify-between py-2'>
                            <span className='text-muted-foreground text-sm'>
                              {specification.field}
                            </span>
                            <span
                              className='text-sm'
                              dangerouslySetInnerHTML={{
                                __html: specification.content
                              }}
                            />
                          </div>
                          {index !== product?.specifications?.length - 1 && (
                            <Separator />
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Product Description */}
                <Card className='border-border/40 shadow-sm'>
                  <CardContent className='p-6'>
                    <h3 className='mb-4 text-lg font-semibold'>
                      Mô tả sản phẩm
                    </h3>
                    <div
                      className='prose prose-sm dark:prose-invert max-w-none'
                      dangerouslySetInnerHTML={{
                        __html: String(product?.description)
                      }}
                    />
                  </CardContent>
                </Card>

                {/* Reviews Section */}
                {product && <ReviewSection product={product} />}
              </div>
            </div>

            {/* Sticky Purchase Section */}
            {product && <QuantityHandling product={product} />}
          </ReviewProvider>
        </VariantHandlingProvider>

        {/* Track product view for recommendations */}
        {product && <ProductViewTracker productId={product.id} />}

        {/* Similar Products - AI-powered recommendations */}
        {product && <SimilarProducts currentProductId={product.id} />}

        {/* Related Products - Fallback */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-2 flex items-center gap-2'>
              <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Sản phẩm khác
              </span>
            </div>

            <div className='mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
              <h2 className='text-2xl font-semibold tracking-tight'>
                Khám phá thêm các sản phẩm của chúng tôi!
              </h2>
              <Link href='/product'>
                <Button size='lg'>Xem tất cả</Button>
              </Link>
            </div>

            <Separator className='mb-6' />

            <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
              {recommendedProducts && recommendedProducts.length > 0
                ? recommendedProducts
                    .slice(0, DEFAULT_ITEMS_PER_PAGE)
                    .map((product) => (
                      <ProductCard
                        product={product}
                        key={product.id}
                        loading={false}
                      />
                    ))
                : [...Array(12)].map((_, index) => (
                    <ProductCard product={null} loading={true} key={index} />
                  ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </div>
  )
}
