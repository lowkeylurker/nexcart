export type AddShopFormSchemaType = {
  phone: string
  provinceId: number
  districtId: number
  wardCode: string
  address: string
}
import http from '@/lib/http'
import { Shop } from '@/types/entities/shop'
import type { ProductListItem } from '@/types/entities/product'
import type { User } from '@/types/entities/user'

export const SHOP_API_PREFIX = '/shops'

// ============ Types ============

export interface ShopPublicProfile {
  seller: User['seller'] & {
    user: Pick<User, 'id' | 'email' | 'avatar'>
  }
  shop: Shop | null
  stats: {
    rating: number
    totalRatings: number
    followerCount: number
    productCount: number
    responseRate: number
    responseTime: string
    joinDate: Date
  }
}

export interface ShopProductsResponse {
  products: ProductListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ShopCoupon {
  id: number
  code: string
  description: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: number
  minOrderValue: number
  maxDiscount: number | null
  usageLimit: number
  usedCount: number
  startDate: Date
  endDate: Date
  isActive: boolean
}

// ============ Existing APIs ============

export const getShopsApi = async () => {
  const response = await http.get<Shop[]>(SHOP_API_PREFIX, {
    credentials: 'include'
  })
  return response.data
}

export const addNewShopApi = async (data: AddShopFormSchemaType) => {
  const response = await http.post(`${SHOP_API_PREFIX}/add`, data, {
    credentials: 'include'
  })
  return response
}

// ============ Public Shop APIs ============

/**
 * Get public shop profile by seller ID
 */
export const getShopPublicProfileApi = async (
  sellerId: string
): Promise<ShopPublicProfile | null> => {
  try {
    const response = await http.get<ShopPublicProfile>(
      `${SHOP_API_PREFIX}/public/${sellerId}`
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Get products for a specific shop/seller
 */
export const getShopProductsApi = async (
  sellerId: string,
  params?: {
    page?: number
    limit?: number
    sort?: 'newest' | 'popular' | 'price_asc' | 'price_desc' | 'best_selling'
    categoryId?: number
    search?: string
  }
): Promise<ShopProductsResponse | null> => {
  try {
    const queryParams = new URLSearchParams()
    queryParams.append('sellerId', sellerId)
    if (params?.page) queryParams.append('page', params.page.toString())
    if (params?.limit) queryParams.append('limit', params.limit.toString())
    if (params?.sort) queryParams.append('sort', params.sort)
    if (params?.categoryId)
      queryParams.append('categoryId', params.categoryId.toString())
    if (params?.search) queryParams.append('search', params.search)

    const response = await http.get<ShopProductsResponse>(
      `/catalog/products?${queryParams.toString()}`
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Get shop coupons/vouchers
 */
export const getShopCouponsApi = async (
  sellerId: string
): Promise<ShopCoupon[]> => {
  try {
    const response = await http.get<ShopCoupon[]>(
      `/promotions/coupons?sellerId=${sellerId}`
    )
    return response.data
  } catch {
    return []
  }
}

/**
 * Follow a shop
 */
export const followShopApi = async (sellerId: string): Promise<boolean> => {
  try {
    await http.post(`${SHOP_API_PREFIX}/${sellerId}/follow`, {})
    return true
  } catch {
    return false
  }
}

/**
 * Unfollow a shop
 */
export const unfollowShopApi = async (sellerId: string): Promise<boolean> => {
  try {
    await http.delete(`${SHOP_API_PREFIX}/${sellerId}/follow`)
    return true
  } catch {
    return false
  }
}

/**
 * Check if user is following a shop
 */
export const checkFollowingApi = async (sellerId: string): Promise<boolean> => {
  try {
    const response = await http.get<{ isFollowing: boolean }>(
      `${SHOP_API_PREFIX}/${sellerId}/is-following`
    )
    return response.data.isFollowing
  } catch {
    return false
  }
}
