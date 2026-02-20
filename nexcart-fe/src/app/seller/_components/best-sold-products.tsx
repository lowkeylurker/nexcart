/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import Image from 'next/image'
import React, { useEffect, useState } from 'react'

import { useSellerProductsQuery } from '@/features/product/queries'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { ProductListItem } from '@/types/entities/product'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export default function BestSoldProducts() {
  const [bestSoldProducts, setBestSoldProducts] = useState<ProductListItem[]>(
    []
  )

  const { currentUser } = useCurrentUser()
  const { data: sellerProducts } = useSellerProductsQuery(
    currentUser?.seller?.id ? String(currentUser.seller.id) : undefined
  )

  useEffect(() => {
    if (sellerProducts) {
      setBestSoldProducts(sellerProducts.products || [])
    }
  }, [sellerProducts])

  const calculateAveragePrice = (product: ProductListItem) => {
    return Math.ceil(
      product.product_variants.reduce((sum, item) => sum + item.price, 0) /
        product.product_variants.length
    )
  }

  return (
    <ul className='space-y-2'>
      {bestSoldProducts?.slice(0, 8)?.map((product) => (
        <li key={product?.id} className='flex items-center gap-4'>
          <div className='flex flex-1 items-center gap-3'>
            <Image
              src={product?.thumbnail_url || DEFAULT_IMAGE_URL}
              alt='Ảnh'
              width={40}
              height={40}
              className='size-10 min-w-10 rounded-lg object-cover'
            />
            <div className='flex flex-col'>
              <span className='line-clamp-1'>{product?.name}</span>
              <span className='text-muted-foreground text-sm'>
                {calculateAveragePrice(product).toLocaleString('vi-vn')}
                <sup>đ</sup>
              </span>
            </div>
          </div>
          <div className='rounded-lg border px-2 py-1.5 text-sm font-semibold'>
            {product?.sold} lượt bán
          </div>
        </li>
      ))}
    </ul>
  )
}
