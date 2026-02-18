'use client'

import { useBrandsQuery } from '@/features/brand/queries'
import { useCategoriesQuery } from '@/features/category/queries'

import CreateProductForm from './create-product-form'

export default function CreateProductClient() {
  const { data: categories = [] } = useCategoriesQuery()
  const { data: brands = [] } = useBrandsQuery()

  return <CreateProductForm categories={categories} brands={brands} />
}
