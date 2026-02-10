import http from '@/lib/http'
import type { AddCartItemPayload, ApiCart } from '@/stores/useCartStore'

export const CART_API_PREFIX = '/cart'

export const getCartApi = async () => {
  const response = await http.get<ApiCart>(CART_API_PREFIX, {
    credentials: 'include'
  })
  return response.data
}

export const addCartItemApi = async (data: AddCartItemPayload) => {
  const response = await http.post<ApiCart>(`${CART_API_PREFIX}/items`, data, {
    credentials: 'include'
  })
  return response.data
}

export const updateCartItemQuantityApi = async (
  data: AddCartItemPayload & { cartId: string }
) => {
  const response = await http.put<ApiCart>(
    `${CART_API_PREFIX}/${data.cartId}/items/${data.product_variant_id}`,
    { quantity: data.quantity },
    { credentials: 'include' }
  )
  return response.data
}

export const deleteCartItemApi = async (data: {
  cartId: string
  sku: string
}) => {
  const response = await http.delete(
    `${CART_API_PREFIX}/${data.cartId}/items/${data.sku}`,
    { credentials: 'include' }
  )
  return response.data
}
