import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

import type { CartProductVariant } from '@/types/entities/product'

// -----------------------------
// Types
// -----------------------------
export interface CartItem {
  product_variant: CartProductVariant
  quantity: number
}

export interface Cart {
  id: number
  cart_items: CartItem[]
}

// API response uses camelCase, so we need mappers
export interface ApiCartItem {
  productVariant: CartProductVariant
  quantity: number
}

export interface ApiCart {
  id: number
  buyerId?: string
  cartItems: ApiCartItem[]
}

// Map API response to store format
export function mapApiCartToStore(apiCart: ApiCart): Cart {
  return {
    id: apiCart.id,
    cart_items: apiCart.cartItems.map((item) => ({
      product_variant: item.productVariant,
      quantity: item.quantity
    }))
  }
}

export type AddCartItemPayload = {
  cart_id: number
  product_variant_id: number
  quantity: number
}

interface CartState {
  // Local cart for guest users
  localCart: Cart
  // Server cart for authenticated users
  serverCart: Cart | null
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
  setServerCart: (cart: Cart | null) => void
  // Loading states
  setLoading: (loading: boolean) => void
  setUpdating: (updating: boolean) => void
  // Computed
  getCart: (isAuthenticated: boolean) => Cart
  getCartItemCount: (isAuthenticated: boolean) => number
}

// -----------------------------
// Store
// -----------------------------
export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => ({
      // Initial state
      localCart: { id: 0, cart_items: [] },
      serverCart: null,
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
      setServerCart: (cart) => set({ serverCart: cart }),

      // Loading states
      setLoading: (loading) => set({ isLoading: loading }),
      setUpdating: (updating) => set({ isUpdating: updating }),

      // Computed helpers
      getCart: (isAuthenticated) => {
        const state = get()
        return isAuthenticated && state.serverCart
          ? state.serverCart
          : state.localCart
      },

      getCartItemCount: (isAuthenticated) => {
        const cart = get().getCart(isAuthenticated)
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
