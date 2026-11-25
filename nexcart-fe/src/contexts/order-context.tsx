'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
  Dispatch,
  SetStateAction
} from 'react'

import { InformationType } from '@/app/(buyer)/checkout/[step]/information'
import { GhnFee } from '@/types/entities/ghn'
import { ApiOrder, Order, OrderItem } from '@/types/entities/order'
import { Shop } from '@/types/entities/shop'
import { Seller } from '@/types/entities/user'
import { PaymentMethod, ShippingMethod } from '@/types/enums/checkout'

const DRAFT_STORAGE_KEY = 'nexcart_checkout_draft'
const COMPLETED_STORAGE_KEY = 'nexcart_completed_order'

export interface CheckoutDraftItem {
  productId: string
  productVariantId: number
  sku: string
  productName: string
  variantName: string
  productSlug: string
  imageUrl: string
  unitPrice: number
  quantity: number
  stock: number
}

export interface CheckoutDraft {
  mode: 'cart' | 'direct'
  cartId?: string
  selectedSkus?: string[]
  items: CheckoutDraftItem[]
}

export interface ClusterOrderListItem {
  seller: Seller
  shop: Shop
  original_price: number
  order_items: OrderItem[]
}

export interface ShippingDataType {
  type: ShippingMethod
  detail: Record<string, unknown> | GhnFee
}

export type CheckoutInfoType = {
  information?: InformationType
  shipping?: ShippingDataType[]
  discountCode?: string[]
  note?: string[]
  payment?: {
    type: PaymentMethod
    detail: Record<string, unknown>
  }[]
}

type OrderContextType = {
  checkoutDraft: CheckoutDraft | null
  setCheckoutDraft: (draft: CheckoutDraft | null) => void
  completedOrder: ApiOrder | null
  setCompletedOrder: (order: ApiOrder | null) => void
  orderItems: OrderItem[]
  setOrderItems: Dispatch<SetStateAction<OrderItem[]>>
  checkoutInfo: CheckoutInfoType | null
  setCheckoutInfo: Dispatch<SetStateAction<CheckoutInfoType | null>>
  clusterOrders: ClusterOrderListItem[]
  setClusterOrders: Dispatch<SetStateAction<ClusterOrderListItem[]>>
  buyNow: boolean
  setBuyNow: Dispatch<SetStateAction<boolean>>
  checkoutData: Order[]
  setCheckoutData: Dispatch<SetStateAction<Order[]>>
}

const OrderContext = createContext<OrderContextType | undefined>(undefined)

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [checkoutDraft, setCheckoutDraftState] =
    useState<CheckoutDraft | null>(null)
  const [completedOrder, setCompletedOrderState] = useState<ApiOrder | null>(
    null
  )
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [checkoutInfo, setCheckoutInfo] = useState<CheckoutInfoType | null>(
    null
  )
  const [clusterOrders, setClusterOrders] = useState<ClusterOrderListItem[]>([])
  const [buyNow, setBuyNow] = useState(false)
  const [checkoutData, setCheckoutData] = useState<Order[]>([])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const savedDraft = sessionStorage.getItem(DRAFT_STORAGE_KEY)
      if (savedDraft) {
        setCheckoutDraftState(JSON.parse(savedDraft) as CheckoutDraft)
      }
      const savedCompleted = sessionStorage.getItem(COMPLETED_STORAGE_KEY)
      if (savedCompleted) {
        setCompletedOrderState(JSON.parse(savedCompleted) as ApiOrder)
      }
    } catch {
      // ignore corrupted session storage
    }
  }, [])

  const setCheckoutDraft = useCallback((draft: CheckoutDraft | null) => {
    setCheckoutDraftState(draft)
    if (typeof window === 'undefined') return
    if (draft) {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
    } else {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY)
    }
  }, [])

  const setCompletedOrder = useCallback((order: ApiOrder | null) => {
    setCompletedOrderState(order)
    if (typeof window === 'undefined') return
    if (order) {
      sessionStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(order))
    } else {
      sessionStorage.removeItem(COMPLETED_STORAGE_KEY)
    }
  }, [])

  return (
    <OrderContext.Provider
      value={{
        checkoutDraft,
        setCheckoutDraft,
        completedOrder,
        setCompletedOrder,
        orderItems,
        setOrderItems,
        checkoutInfo,
        setCheckoutInfo,
        clusterOrders,
        setClusterOrders,
        buyNow,
        setBuyNow,
        checkoutData,
        setCheckoutData
      }}
    >
      {children}
    </OrderContext.Provider>
  )
}

export const useOrder = (): OrderContextType => {
  const context = useContext(OrderContext)
  if (!context) {
    throw new Error('useOrder must be used within a OrderProvider')
  }
  return context
}
