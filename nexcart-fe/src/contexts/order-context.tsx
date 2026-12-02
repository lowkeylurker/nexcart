'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
  Dispatch,
  SetStateAction
} from 'react'

import { InformationType } from '@/app/(buyer)/checkout/[step]/information'
import type { PlaceOrderPayload } from '@/features/order/order.service'
import { useAuth } from '@/providers/AuthProvider'
import { GhnFee } from '@/types/entities/ghn'
import { Order, OrderItem } from '@/types/entities/order'
import { Shop } from '@/types/entities/shop'
import { Seller } from '@/types/entities/user'
import { PaymentMethod, ShippingMethod } from '@/types/enums/checkout'

const DRAFT_STORAGE_KEY = 'nexcart_checkout_draft'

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

export interface CheckoutAttempt {
  payload: PlaceOrderPayload & { idempotencyKey: string }
  placedOrder?: { id: string; orderCode: string; finalPrice: number }
}

interface StoredCheckout {
  draft: CheckoutDraft | null
  attempt: CheckoutAttempt | null
}

const EMPTY_CHECKOUT: StoredCheckout = { draft: null, attempt: null }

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
  checkoutReady: boolean
  checkoutAttempt: CheckoutAttempt | null
  setCheckoutAttempt: (attempt: CheckoutAttempt | null) => void
  clearCheckout: () => void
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
  const { user } = useAuth()
  return (
    <BuyerOrderProvider key={user?.id ?? 'guest'} buyerId={user?.id}>
      {children}
    </BuyerOrderProvider>
  )
}

function BuyerOrderProvider({
  buyerId,
  children
}: {
  buyerId?: string
  children: ReactNode
}) {
  const checkoutRef = useRef(EMPTY_CHECKOUT)
  const [checkout, setCheckout] = useState(EMPTY_CHECKOUT)
  const [checkoutReady, setCheckoutReady] = useState(false)
  const storageKey = buyerId ? `${DRAFT_STORAGE_KEY}:${buyerId}` : null
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [checkoutInfo, setCheckoutInfo] = useState<CheckoutInfoType | null>(
    null
  )
  const [clusterOrders, setClusterOrders] = useState<ClusterOrderListItem[]>([])
  const [buyNow, setBuyNow] = useState(false)
  const [checkoutData, setCheckoutData] = useState<Order[]>([])

  useEffect(() => {
    if (storageKey) {
      try {
        const stored = sessionStorage.getItem(storageKey)
        if (stored) {
          checkoutRef.current = JSON.parse(stored) as StoredCheckout
          setCheckout(checkoutRef.current)
        }
      } catch {
        checkoutRef.current = EMPTY_CHECKOUT
      }
    }
    setCheckoutReady(true)
  }, [storageKey])

  const saveCheckout = useCallback(
    (next: StoredCheckout) => {
      if (storageKey) {
        if (next.draft || next.attempt) {
          sessionStorage.setItem(storageKey, JSON.stringify(next))
        } else {
          sessionStorage.removeItem(storageKey)
        }
      }
      checkoutRef.current = next
      setCheckout(next)
    },
    [storageKey]
  )

  const setCheckoutDraft = useCallback(
    (draft: CheckoutDraft | null) => {
      if (checkoutRef.current.attempt) return
      saveCheckout({ draft, attempt: null })
    },
    [saveCheckout]
  )

  const setCheckoutAttempt = useCallback(
    (attempt: CheckoutAttempt | null) => {
      if (!storageKey) throw new Error('Vui lòng đăng nhập để đặt hàng')
      saveCheckout({ ...checkoutRef.current, attempt })
    },
    [saveCheckout, storageKey]
  )

  const clearCheckout = useCallback(
    () => saveCheckout(EMPTY_CHECKOUT),
    [saveCheckout]
  )

  return (
    <OrderContext.Provider
      value={{
        checkoutDraft: checkout.draft,
        setCheckoutDraft,
        checkoutReady,
        checkoutAttempt: checkout.attempt,
        setCheckoutAttempt,
        clearCheckout,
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
