/* eslint-disable @typescript-eslint/no-explicit-any */
import { dehydrate } from '@tanstack/react-query'
import type { Metadata } from 'next'

import {
  getProductDetailsApi,
  getProductsApi
} from '@/features/product/product.service'
import { productKeys } from '@/features/product/queries'
import { HttpError } from '@/lib/http'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

import ProductDetailClient from './product-detail-client'

// Generate dynamic metadata for SEO
export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductDetailsApi(slug).catch((error: unknown) => {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  })

  if (!product) return { title: 'Không tìm thấy sản phẩm' }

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
  const queryClient = createQueryClient()

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: productKeys.detail(String(productSlug)),
      queryFn: () => getProductDetailsApi(String(productSlug))
    }),
    queryClient.prefetchQuery({
      queryKey: productKeys.list(),
      queryFn: () => getProductsApi()
    })
  ])

  return (
    <HydrateClient state={dehydrate(queryClient)}>
      <ProductDetailClient slug={String(productSlug)} />
    </HydrateClient>
  )
}
