import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

import type { CartProductVariant } from '@/types/entities/product'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

// -----------------------------
// Types
// -----------------------------
export interface CartItem {
  product_variant: CartProductVariant
  quantity: number
}

export interface Cart {
  id: number
  serverId?: string
  cart_items: CartItem[]
}

export interface ApiCartItem {
  id: string
  productId: string
  sku: string
  quantity: number
  addedAt?: string | Date
  productName?: string
  productSlug?: string
  variantName?: string
  imageUrl?: string | null
  price?: number
  discount?: number
  effectivePrice?: number
  stock?: number
}

export interface ApiCart {
  id: string
  userId?: string | null
  sessionId?: string | null
  status?: string
  items: ApiCartItem[]
}

function stableNumericId(input: string, fallbackIndex: number): number {
  const parsed = Number(input)
  if (Number.isFinite(parsed) && parsed > 0) return parsed
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash) || fallbackIndex + 1
}

// Map BE CartDto response to storefront store format
export function mapApiCartToStore(apiCart: ApiCart): Cart {
  return {
    id: stableNumericId(String(apiCart.id), 0),
    serverId: String(apiCart.id),
    cart_items: (apiCart.items || []).map((item, idx) => {
      const unitPrice =
        item.effectivePrice ??
        Math.max(
          0,
          Math.round((item.price ?? 0) * (1 - (item.discount ?? 0) / 100))
        )
      const stock = item.stock ?? 0
      const displayName = item.variantName
        ? `${item.productName || item.sku} (${item.variantName})`
        : item.productName || item.sku
      const img = item.imageUrl || DEFAULT_IMAGE_URL

      return {
        quantity: item.quantity,
        product_variant: {
          id: stableNumericId(item.id || item.sku, idx),
          sku: item.sku,
          name: displayName,
          price: unitPrice,
          discount: item.discount ?? 0,
          stock,
          weight: 100,
          length: 68,
          width: 24,
          height: 4,
          image_url: img,
          shop_product_variants: [
            {
              id: idx + 1,
              shop: {
                id: 1,
                name: 'NexCart Badminton Official'
              } as unknown as CartProductVariant['shop_product_variants'][number]['shop'],
              stock_quantity: stock,
              sold_quantity: 0
            }
          ],
          product_variant_option_values: [],
          product: {
            id: Number(item.productId) || 0,
            name: item.productName || item.sku,
            sku: item.sku,
            description: '',
            thumbnail_url: img,
            rating: 0,
            sold: 0,
            slug: item.productSlug || '',
            created_at: new Date(),
            updated_at: new Date()
          }
        }
      }
    })
  }
}

export type AddCartItemPayload = {
  productId: string
  sku: string
  quantity: number
}

const EMPTY_SERVER_CART: Cart = { id: 0, cart_items: [] }

interface CartState {
  // Local cart for guest users
  localCart: Cart
  // Server cart for authenticated users
  serverCarts: Record<string, Cart | null>
  // Loading states
  isLoading: boolean
  isUpdating: boolean
}

interface CartActions {
  // Local cart actions (for guest users)
  addToLocalCart: (item: CartItem) => void
  updateLocalCartQuantity: (productVariantId: number, quantity: number) => void
  removeFromLocalCart: (productVariantId: number) => void
  clearLocalCart: () => void
  // Server cart sync
  setServerCart: (cart: Cart | null, buyerId?: string) => void
  // Loading states
  setLoading: (loading: boolean) => void
  setUpdating: (updating: boolean) => void
  // Computed
  getCart: (isAuthenticated: boolean, buyerId?: string) => Cart
  getCartItemCount: (isAuthenticated: boolean, buyerId?: string) => number
}

// -----------------------------
// Store
// -----------------------------
export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => ({
      // Initial state
      localCart: { id: 0, cart_items: [] },
      serverCarts: {},
      isLoading: false,
      isUpdating: false,

      // Local cart actions
      addToLocalCart: (item) =>
        set((state) => {
          const existingIndex = state.localCart.cart_items.findIndex(
            (i) => i.product_variant.id === item.product_variant.id
          )

          if (existingIndex >= 0) {
            const updatedItems = [...state.localCart.cart_items]
            updatedItems[existingIndex].quantity += item.quantity
            return {
              localCart: { ...state.localCart, cart_items: updatedItems }
            }
          }

          return {
            localCart: {
              ...state.localCart,
              cart_items: [...state.localCart.cart_items, item]
            }
          }
        }),

      updateLocalCartQuantity: (productVariantId, quantity) =>
        set((state) => {
          const updatedItems = state.localCart.cart_items.map((item) =>
            item.product_variant.id === productVariantId
              ? { ...item, quantity }
              : item
          )
          return {
            localCart: { ...state.localCart, cart_items: updatedItems }
          }
        }),

      removeFromLocalCart: (productVariantId) =>
        set((state) => ({
          localCart: {
            ...state.localCart,
            cart_items: state.localCart.cart_items.filter(
              (item) => item.product_variant.id !== productVariantId
            )
          }
        })),

      clearLocalCart: () => set({ localCart: { id: 0, cart_items: [] } }),

      // Server cart sync
      setServerCart: (cart, buyerId) => {
        if (buyerId) {
          set((state) => ({
            serverCarts: { ...state.serverCarts, [buyerId]: cart }
          }))
        }
      },

      // Loading states
      setLoading: (loading) => set({ isLoading: loading }),
      setUpdating: (updating) => set({ isUpdating: updating }),

      // Computed helpers
      getCart: (isAuthenticated, buyerId) => {
        const state = get()
        if (!isAuthenticated) return state.localCart
        return (buyerId && state.serverCarts[buyerId]) || EMPTY_SERVER_CART
      },

      getCartItemCount: (isAuthenticated, buyerId) => {
        const cart = get().getCart(isAuthenticated, buyerId)
        return cart.cart_items.length
      }
    }),
    {
      name: 'nexcart-cart-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ localCart: state.localCart })
    }
  )
)
