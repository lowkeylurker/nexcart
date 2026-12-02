import http from '@/lib/http'
import type { AddCartItemPayload, ApiCart } from '@/stores/useCartStore'

export const CART_API_PREFIX = '/cart'

export const getCartApi = async (token?: string, signal?: AbortSignal) => {
  const response = await http.get<ApiCart>(CART_API_PREFIX, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal
  })
  return response.data
}

export const addCartItemApi = async (
  data: AddCartItemPayload,
  token?: string
) => {
  const response = await http.post<ApiCart>(`${CART_API_PREFIX}/items`, data, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  })
  return response.data
}

export const updateCartItemQuantityApi = async (
  data: {
    cartId: string
    sku: string
    quantity: number
  },
  token?: string
) => {
  const response = await http.put<ApiCart>(
    `${CART_API_PREFIX}/${data.cartId}/items/${encodeURIComponent(data.sku)}`,
    { quantity: data.quantity },
    {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    }
  )
  return response.data
}

export const deleteCartItemApi = async (
  data: {
    cartId: string
    sku: string
  },
  token?: string
) => {
  const response = await http.delete(
    `${CART_API_PREFIX}/${data.cartId}/items/${encodeURIComponent(data.sku)}`,
    {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    }
  )
  return response.data
}
