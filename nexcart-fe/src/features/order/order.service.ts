import { ClusterOrderListItem } from '@/contexts/order-context'
import http from '@/lib/http'
import { ApiOrder, Order } from '@/types/entities/order'
import { ShippingMethod } from '@/types/enums/checkout'
import { OrderStatus } from '@/types/enums/order-status'

export const ORDER_API_PREFIX = '/orders'

export type PlaceOrderPayload = {
  cartId?: string
  selectedSkus?: string[]
  directItems?: { sku: string; quantity: number }[]
  idempotencyKey?: string
  buyerAddressId?: number
  shippingMethod?: ShippingMethod
  shippingFee?: number
  note?: string
}

export type AddOrderPayload = {
  seller_id: string
  shop_id: number
  buyer_address_id: number
  original_price: number
  discount_code: string
  note: string
  final_price: number
  shipping_fee: number
  shipping_method: ShippingMethod
  order_items: {
    product_variant_id: number
    quantity: number
    price_at_purchase: number
  }[]
}

export type ClusterOrderPayload = {
  order_items: {
    product_variant_id: number
    quantity: number
  }[]
}

export const getOrdersApi = async (token?: string, signal?: AbortSignal) => {
  const response = await http.get<ApiOrder[]>(`${ORDER_API_PREFIX}/user/me`, {
    credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal
  })
  return response.data
}

export const getOrderByNumberApi = async (orderNumber: string, token?: string, signal?: AbortSignal) => {
  const response = await http.get<ApiOrder>(
    `${ORDER_API_PREFIX}/${encodeURIComponent(orderNumber)}`,
    {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal
    }
  )
  return response.data
}

export const placeOrderApi = async (
  data: PlaceOrderPayload,
  token?: string
) => {
  const response = await http.post<ApiOrder>(
    `${ORDER_API_PREFIX}/place`,
    data,
    {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    }
  )
  return response.data
}

export const clusterOrdersApi = async (data: ClusterOrderPayload) => {
  const response = await http.post<ClusterOrderListItem[]>(
    `${ORDER_API_PREFIX}/cluster`,
    data
  )
  return response.data
}

export const addOrderApi = async (data: AddOrderPayload) => {
  const response = await http.post<Order>(`${ORDER_API_PREFIX}/create`, data)
  return response.data!
}

export const updateOrderStatusApi = async (data: {
  orderId: string
  status: OrderStatus
}) => {
  const response = await http.put<Order>(`${ORDER_API_PREFIX}/update`, data)
  return response.data
}

export const createMomoPaymentApi = async (data: AddOrderPayload[]) => {
  const response = await http.post<{ payUrl: string }>(
    `${ORDER_API_PREFIX}/create-momo-payment`,
    data
  )
  return response.data
}
