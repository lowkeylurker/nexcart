'use client'

import { ShieldCheck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { ChatNowButton } from '@/components/features/chat'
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
} from '@/components/ui/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Container } from '@/components/ui/Container'
import { Ratings } from '@/components/ui/Ratings'
import { Separator } from '@/components/ui/Separator'
import { ReviewProvider } from '@/contexts/ReviewProvider'
import { VariantHandlingProvider } from '@/contexts/VariantHandlingProvider'
import {
  useProductDetailsQuery,
  useProductsQuery
} from '@/features/product/queries'
import { DEFAULT_IMAGE_URL, DEFAULT_ITEMS_PER_PAGE } from '@/utils/constants'

import ChooseProductVariant from './ChooseProductVariant'
import QuantityHandling from './QuantityHandling'
import ReviewSection from './ReviewSection'
import ShowAddress from './ShowAddress'

export default function ProductDetailClient({ slug }: { slug: string }) {
  const { data: product } = useProductDetailsQuery(slug)
  const { data: recommendedData } = useProductsQuery()

  const averagePrice = product?.product_variants.length
    ? Math.ceil(
        product.product_variants.reduce((sum, pv) => sum + pv.price, 0) /
          product.product_variants.length
      )
    : 0

  const recommendedProducts = recommendedData?.products || []

  return (
    <div className='bg-paper text-ink'>
      <Container className='space-y-8 py-8'>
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
            <div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
              <div className='lg:col-span-1'>
                <Card className='border-rule bg-paper border lg:sticky lg:top-[calc(var(--buyer-header-height)+1rem)]'>
                  <CardContent className='p-4'>
                    <div className='border-rule bg-paper-2 overflow-hidden rounded-control border'>
                      <Image
                        width={400}
                        height={400}
                        src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
                        alt={String(product?.name)}
                        className='aspect-square w-full object-cover'
                      />
                    </div>
                    <div className='mt-4 flex flex-wrap gap-2'>
                      {product?.product_variants.map((variant) => (
                        <div key={variant.id}>
                          <Image
                            width={64}
                            height={64}
                            src={variant.image_url || DEFAULT_IMAGE_URL}
                            alt={variant.name}
                            className='border-rule hover:border-ink h-16 w-16 cursor-pointer rounded-control border object-cover transition-colors duration-150'
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className='space-y-6 lg:col-span-2'>
                <Card className='border-rule bg-paper border'>
                  <CardContent className='p-6'>
                    <span className='bg-signal text-accent-ink font-mono-spec mb-3 inline-flex items-center rounded-control px-2.5 py-1 text-xs font-medium'>
                      {product?.product_variants.some((variant) => (variant.stock ?? 0) > 0) ? 'Còn hàng' : 'Hết hàng'}
                    </span>
                    <h1 className='font-display-sport text-ink text-3xl sm:text-4xl'>
                      {product?.name}
                    </h1>

                    <div className='text-muted-ink mt-3 flex items-center gap-3 text-sm'>
                      <span className='font-mono-spec'>
                        {product?.rating || 0}
                      </span>
                      <Ratings rating={product?.rating || 0} variant='yellow' />
                      <Separator orientation='vertical' className='h-4' />
                      <span className='font-mono-spec'>
                        Đã bán: {product?.sold || 0}
                      </span>
                    </div>

                    {product && product.product_variants.length > 0 && (
                      <ChooseProductVariant product={product} />
                    )}
                  </CardContent>
                </Card>

                {product && product.product_variants.length > 0 && (
                  <QuantityHandling product={product} />
                )}

                {/* Single-Shop Store Assurance */}
                <Card className='border-rule bg-paper-2 border'>
                  <CardContent className='flex flex-wrap items-center justify-between gap-4 p-5'>
                    <div className='flex items-center gap-3'>
                      <div className='bg-chrome text-signal flex h-10 w-10 items-center justify-center rounded-control'>
                        <ShieldCheck className='h-5 w-5' />
                      </div>
                      <div>
                        <h2 className='font-display-sport text-ink text-lg'>
                          {product?.seller?.name || 'NexCart Badminton Official'}
                        </h2>
                        <p className='text-muted-ink text-xs'>
                          Cam kết hàng chính hãng, hỗ trợ tư vấn thông số và
                          đổi trả 7 ngày.
                        </p>
                      </div>
                    </div>
                    <div className='flex items-center gap-2'>
                      {product && (
                        <ChatNowButton
                          shopId={1}
                          productId={String(product.id)}
                          productName={product.name}
                          productImage={product.thumbnail_url}
                          size='sm'
                        >
                          Chat với shop
                        </ChatNowButton>
                      )}
                      <Link href='/about-us'>
                        <Button variant='outline' size='sm'>
                          Về cửa hàng
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                <Card className='border-rule bg-paper border'>
                  <CardContent className='p-6'>
                    <h3 className='font-display-sport text-ink mb-3 text-xl'>
                      Thông tin vận chuyển
                    </h3>
                    <ShowAddress />
                    <Separator className='my-3' />
                    <div className='text-muted-ink font-mono-spec text-xs'>
                      GHN / GHTK: đóng gói ống chống gãy chuyên dụng
                    </div>
                  </CardContent>
                </Card>

                <Card className='border-rule bg-paper border'>
                  <CardContent className='p-6'>
                    <h3 className='font-display-sport text-ink mb-4 text-xl'>
                      Thông số kỹ thuật
                    </h3>
                    <div className='divide-rule divide-y'>
                      {product?.specifications?.map((specification, index) => (
                        <div
                          key={index}
                          className='flex items-center justify-between py-2.5'
                        >
                          <span className='text-muted-ink text-sm'>
                            {specification.field}
                          </span>
                          <span
                            className='font-mono-spec text-ink text-sm font-medium'
                            dangerouslySetInnerHTML={{
                              __html: specification.content
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className='border-rule bg-paper border'>
                  <CardContent className='p-6'>
                    <h3 className='font-display-sport text-ink mb-4 text-xl'>
                      Mô tả sản phẩm
                    </h3>
                    <div
                      className='prose prose-sm max-w-none'
                      dangerouslySetInnerHTML={{
                        __html: String(product?.description)
                      }}
                    />
                  </CardContent>
                </Card>

                {product && <ReviewSection product={product} />}
              </div>
            </div>

          </ReviewProvider>
        </VariantHandlingProvider>

        {product && <ProductViewTracker productId={product.id} />}
        {product && <SimilarProducts currentProductId={product.id} />}

        <section className='space-y-6 pt-4'>
          <div className='border-ink flex flex-col gap-4 border-b-2 pb-3 sm:flex-row sm:items-end sm:justify-between'>
            <h2 className='font-display-sport text-ink text-3xl'>
              Sản phẩm liên quan
            </h2>
            <Link href='/product'>
              <Button variant='outline' size='sm'>
                Xem tất cả
              </Button>
            </Link>
          </div>

          <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
            {recommendedProducts && recommendedProducts.length > 0
              ? recommendedProducts
                  .slice(0, DEFAULT_ITEMS_PER_PAGE)
                  .map((item) => (
                    <ProductCard product={item} key={item.id} loading={false} />
                  ))
              : [...Array(8)].map((_, index) => (
                  <ProductCard product={null} loading={true} key={index} />
                ))}
          </div>
        </section>
      </Container>
    </div>
  )
}
