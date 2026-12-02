import { OrderStatus } from '../enums/order-status'

import { Address } from './address'
import { ProductVariant } from './product'
import { Shop } from './shop'
import { Buyer, Seller } from './user'

export interface OrderItem {
  product_variant: ProductVariant
  quantity: number
  price_at_purchase: number
}

export interface ApiOrderItem {
  id: string | number
  productId?: string
  sku?: string
  productName?: string
  unitPrice?: number
  quantity: number
  subtotal?: number
  priceAtPurchase?: number
  productVariant?: {
    id: number
    sku: string
    name: string
    imageUrl?: string | null
    product?: {
      id: number
      name: string
      slug: string
      thumbnailUrl?: string | null
    }
  }
}

export interface ApiOrder {
  id: string | number
  orderNumber?: string
  orderCode: string
  status: string
  paymentStatus?: string
  codInitialized?: boolean
  finalPrice: number
  totalAmount?: number
  shippingFee: number
  shippingMethod: string
  note?: string | null
  createdAt?: string | Date
  updatedAt?: string | Date
  buyerAddress?: {
    id?: number
    address: string
    provinceId?: number
    districtId?: number
    wardCode?: string
  } | null
  items?: ApiOrderItem[]
  orderItems?: ApiOrderItem[]
  shop?: {
    id: number
    name: string
    phone?: string
    address?: string
  }
}

export interface Order {
  id: number
  order_code: string
  final_price: number
  status: OrderStatus
  payment_status?: string
  note?: string
  shipping_fee: number
  shipping_method: string
  created_at?: Date
  updated_at?: Date

  buyer_address: Address
  buyer_address_string?: string
  buyer: Buyer
  seller: Seller
  shop: Shop
  order_items: OrderItem[]
}
