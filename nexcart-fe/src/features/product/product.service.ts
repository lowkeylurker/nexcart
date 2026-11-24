export type CreateProductFormSchemaType = {
  name: string
  description: string
  category_id: number
  brand_id: number
  thumbnail_url: File
  specifications: {
    field: string
    content: string
  }[]
  product_variants: {
    sku: string
    name: string
    discount: string
    price: string
    width: string
    length: string
    height: string
    weight: string
  }[]
  shop_product_variants: {
    shop_id: number
    product_variant_sku: string
    stock_quantity: number
  }[]
}
import http from '@/lib/http'
import { Brand } from '@/types/entities/brand'
import { Category } from '@/types/entities/category'
import { Product, ProductListItem } from '@/types/entities/product'

export const PRODUCT_API_PREFIX = '/catalog/products'

export type GetProductsWithFiltersResponseType = {
  products: ProductListItem[]
  categories: Category[]
  brands: Brand[]
  meta: { total: number; page: number; limit: number }
}

export type GetProductsResponseType = {
  products: ProductListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const getProductsApi = async () => {
  const response = await http.get<GetProductsResponseType>(
    `${PRODUCT_API_PREFIX}`
  )
  return response.data
}

export const getSellerProductsApi = async (sellerId: string) => {
  const response = await http.get<GetProductsResponseType>(
    `${PRODUCT_API_PREFIX}?sellerId=${sellerId}`
  )
  return response.data
}

export const getProductsWithFiltersApi = async (searchPath = '') => {
  const response = await http.get<GetProductsWithFiltersResponseType>(
    `${PRODUCT_API_PREFIX}${searchPath}`
  )
  return response.data
}

export const getProductDetailsApi = async (slug: string | undefined) => {
  const response = await http.get<Product>(`${PRODUCT_API_PREFIX}/${slug}`)
  return response.data
}

export const createProductApi = async (data: CreateProductFormSchemaType) => {
  const response = await http.post(`${PRODUCT_API_PREFIX}`, data, {
    credentials: 'include'
  })
  return response.data
}
