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
import {
  Product,
  ProductListItem,
  ProductVariant
} from '@/types/entities/product'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export const PRODUCT_API_PREFIX = '/catalog/products'

interface ApiProductVariant {
  id: number
  sku: string
  name: string
  price: number
  discount: number
  stock?: number
  imageUrl?: string | null
  image_url?: string | null
  weight?: number
  dimensions?: { length?: number; width?: number; height?: number }
  shop_product_variants?: ProductVariant['shop_product_variants']
  product_variant_option_values?: ProductVariant['product_variant_option_values']
}

interface ApiProductRaw {
  id: number
  name: string
  sku: string
  slug: string
  description?: string
  price?: number
  thumbnailUrl?: string | null
  thumbnail_url?: string | null
  rating?: number
  sold?: number
  createdAt?: string | Date
  updatedAt?: string | Date
  created_at?: Date
  updated_at?: Date
  categoryId?: number
  categoryName?: string
  category?: Category
  brandId?: number
  brandName?: string
  brand?: Brand
  variants?: ApiProductVariant[]
  product_variants?: ApiProductVariant[]
  specifications?: Product['specifications']
  reviews?: Product['reviews']
}

function normalizeVariant(
  raw: ApiProductVariant,
  fallbackThumb: string
): ProductVariant {
  const stock = raw.stock ?? raw.shop_product_variants?.[0]?.stock_quantity ?? 0
  return {
    id: raw.id,
    sku: raw.sku,
    name: raw.name,
    price: Number(raw.price) || 0,
    discount: Number(raw.discount) || 0,
    stock,
    weight: raw.weight ?? 100,
    length: raw.dimensions?.length ?? 68,
    width: raw.dimensions?.width ?? 24,
    height: raw.dimensions?.height ?? 4,
    image_url:
      raw.imageUrl || raw.image_url || fallbackThumb || DEFAULT_IMAGE_URL,
    shop_product_variants: raw.shop_product_variants ?? [
      {
        id: raw.id,
        shop: {
          id: 1,
          name: 'NexCart Badminton Official'
        } as unknown as ProductVariant['shop_product_variants'][number]['shop'],
        stock_quantity: stock,
        sold_quantity: 0
      }
    ],
    product_variant_option_values: raw.product_variant_option_values ?? []
  }
}

export function normalizeProduct(raw: ApiProductRaw): Product {
  const thumb = raw.thumbnailUrl || raw.thumbnail_url || DEFAULT_IMAGE_URL
  const rawVariants = raw.variants || raw.product_variants || []
  return {
    id: raw.id,
    name: raw.name,
    sku: raw.sku,
    slug: raw.slug,
    description: raw.description ?? '',
    thumbnail_url: thumb,
    rating: Number(raw.rating) || 0,
    sold: Number(raw.sold) || 0,
    created_at: new Date(raw.createdAt || raw.created_at || Date.now()),
    updated_at: new Date(raw.updatedAt || raw.updated_at || Date.now()),
    category:
      raw.category ??
      ({
        id: raw.categoryId ?? 0,
        name: raw.categoryName ?? '',
        slug: ''
      } as Category),
    brand:
      raw.brand ??
      ({
        id: raw.brandId ?? 0,
        name: raw.brandName ?? '',
        slug: ''
      } as Brand),
    product_variants: rawVariants.map((v) => normalizeVariant(v, thumb)),
    price: raw.price,
    specifications: raw.specifications ?? [],
    reviews: raw.reviews ?? []
  }
}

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

export const getProductsApi = async (): Promise<GetProductsResponseType> => {
  const response = await http.get<{
    products: ApiProductRaw[]
    total: number
    page: number
    limit: number
    totalPages: number
  }>(`${PRODUCT_API_PREFIX}`)
  return {
    ...response.data,
    products: (response.data?.products || []).map(normalizeProduct)
  }
}

export const getSellerProductsApi = async (_sellerId: string) => {
  return getProductsApi()
}

export const getProductsWithFiltersApi = async (searchPath = '') => {
  const response = await http.get<{
    products: ApiProductRaw[]
    categories?: Category[]
    brands?: Brand[]
    total?: number
    page?: number
    limit?: number
    meta?: { total: number; page: number; limit: number }
  }>(`${PRODUCT_API_PREFIX}${searchPath}`)
  const payload = response.data
  return {
    products: (payload?.products || []).map(normalizeProduct),
    categories: payload?.categories || [],
    brands: payload?.brands || [],
    meta: payload?.meta ?? {
      total: payload?.total ?? 0,
      page: payload?.page ?? 1,
      limit: payload?.limit ?? 20
    }
  }
}

export const getProductDetailsApi = async (slug: string | undefined) => {
  const response = await http.get<ApiProductRaw>(
    `${PRODUCT_API_PREFIX}/${slug}`
  )
  return normalizeProduct(response.data)
}

export const createProductApi = async (data: CreateProductFormSchemaType) => {
  const response = await http.post(`${PRODUCT_API_PREFIX}`, data, {
    credentials: 'include'
  })
  return response.data
}
