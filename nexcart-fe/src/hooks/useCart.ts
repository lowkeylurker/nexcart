'use client'

import { useQueryClient } from '@tanstack/react-query'
import { cloneDeep } from 'lodash'
import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'

import {
  cartKeys,
  useAddCartItemMutation,
  useCartQuery,
  useDeleteCartItemMutation,
  useUpdateCartItemQuantityMutation
} from '@/features/cart/queries'
import { useAuth } from '@/providers/AuthProvider'
import { useCartStore, mapApiCartToStore } from '@/stores'
import type { Cart, CartItem } from '@/stores/useCartStore'
import type { CartProductVariant, Product, ProductListItem } from '@/types/entities/product'

/**
 * Hook for Cart operations throughout the app
 * Replaces Redux cart slice with Zustand + TanStack Query
 */
export function useCart() {
  const queryClient = useQueryClient()
  const { isSignedIn } = useAuth()

  // Cart Store - local cart for guests
  const {
    localCart,
    setServerCart,
    addToLocalCart,
    updateLocalCartQuantity,
    removeFromLocalCart,
    clearLocalCart,
    getCart,
    isUpdating,
    setUpdating
  } = useCartStore()

  // Fetch cart from server (only for authenticated users)
  const cartQuery = useCartQuery(!!isSignedIn)

  // Sync server cart to store
  useEffect(() => {
    if (cartQuery.data && isSignedIn) {
      setServerCart(mapApiCartToStore(cartQuery.data))
    }
  }, [cartQuery.data, isSignedIn, setServerCart])

  // Add item mutation
  const addItemMutation = useAddCartItemMutation()

  // Update quantity mutation
  const updateQuantityMutation = useUpdateCartItemQuantityMutation()

  // Remove item mutation
  const removeItemMutation = useDeleteCartItemMutation()

  // Get current cart based on auth status
  const currentCart = getCart(!!isSignedIn)

  // Refetch cart (for server-side cart)
  const refetchCart = useCallback(() => {
    if (isSignedIn) {
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() })
    }
  }, [isSignedIn, queryClient])

  // Add item to cart
  const addToCart = useCallback(
    (productVariant: CartProductVariant, quantity: number) => {
      if (isSignedIn && currentCart) {
        addItemMutation.mutate(
          {
            cart_id: currentCart.id,
            product_variant_id: productVariant.id,
            quantity
          },
          {
            onSuccess: (data) => {
              if (data) {
                setServerCart(mapApiCartToStore(data))
              }
              toast.success('Đã thêm vào giỏ hàng!')
            },
            onError: () => {
              toast.error('Không thể thêm vào giỏ hàng')
            },
            onSettled: () => setUpdating(false)
          }
        )
      } else {
        addToLocalCart({
          product_variant: productVariant,
          quantity
        })
        toast.success('Đã thêm vào giỏ hàng!')
      }
    },
    [
      isSignedIn,
      currentCart,
      addItemMutation,
      addToLocalCart,
      setServerCart,
      setUpdating
    ]
  )

  // Add item from product (helper for product pages)
  const addProductToCart = useCallback(
    (product: Product | ProductListItem, productVariantId: number, quantity: number) => {
      const productVariant = product.product_variants.find(
        (pv) => pv.id === productVariantId
      )!

      if (isSignedIn && currentCart) {
        addItemMutation.mutate(
          {
            cart_id: currentCart.id,
            product_variant_id: productVariantId,
            quantity
          },
          {
            onSuccess: (data) => {
              if (data) {
                setServerCart(mapApiCartToStore(data))
              }
              toast.success('Đã thêm vào giỏ hàng!')
            },
            onError: () => {
              toast.error('Không thể thêm vào giỏ hàng')
            },
            onSettled: () => setUpdating(false)
          }
        )
      } else {
        // Build cart product variant for local cart
        const { category, brand, product_variants, ...restProduct } = product
        const cartProductVariant: CartProductVariant = {
          ...productVariant,
          product: restProduct
        }
        addToLocalCart({
          product_variant: cartProductVariant,
          quantity
        })
        toast.success('Đã thêm vào giỏ hàng!')
      }
    },
    [
      isSignedIn,
      currentCart,
      addItemMutation,
      addToLocalCart,
      setServerCart,
      setUpdating
    ]
  )

  // Update cart quantity
  const updateCartQuantity = useCallback(
    (productVariantId: number, quantity: number) => {
      if (isSignedIn && currentCart) {
        setUpdating(true)
        updateQuantityMutation.mutate(
          {
            cart_id: currentCart.id,
            cartId: String(currentCart.id),
            product_variant_id: productVariantId,
            quantity
          },
          {
            onError: () => {
              toast.error('Không thể cập nhật số lượng')
            },
            onSettled: () => setUpdating(false)
          }
        )
      } else {
        updateLocalCartQuantity(productVariantId, quantity)
      }
    },
    [
      currentCart,
      isSignedIn,
      setUpdating,
      updateLocalCartQuantity,
      updateQuantityMutation
    ]
  )

  // Optimistic update for cart quantity (used in cart page)
  const updateCartQuantityOptimistic = useCallback(
    (productVariantId: number, increment: boolean) => {
      const cloneCart = cloneDeep(currentCart)!
      let changedCartItem: CartItem | null = null

      cloneCart.cart_items = cloneCart.cart_items.map((item) => {
        const { product_variant, quantity } = item
        if (product_variant.id === productVariantId) {
          const updated = cloneDeep(item)
          if (increment) {
            const totalStock =
              product_variant.shop_product_variants?.reduce(
                (sum: number, spv: { stock_quantity: number }) =>
                  sum + spv.stock_quantity,
                0
              ) || 999
            if (quantity < totalStock) {
              updated.quantity = quantity + 1
            }
          } else {
            if (quantity > 1) {
              updated.quantity = quantity - 1
            }
          }
          changedCartItem = updated
          return updated
        }
        return item
      })

      // Update local state optimistically
      if (!isSignedIn) {
        if (increment) {
          const current = localCart.cart_items.find(
            (item) => item.product_variant.id === productVariantId
          )
          if (current) {
            updateLocalCartQuantity(productVariantId, current.quantity + 1)
          }
        } else {
          const current = localCart.cart_items.find(
            (item) => item.product_variant.id === productVariantId
          )
          if (current && current.quantity > 1) {
            updateLocalCartQuantity(productVariantId, current.quantity - 1)
          }
        }
      }

      return { cart: cloneCart, changedItem: changedCartItem }
    },
    [currentCart, isSignedIn, localCart, updateLocalCartQuantity]
  )

  // Remove item from cart
  const removeFromCart = useCallback(
    (productVariantId: number) => {
      if (isSignedIn && currentCart) {
        const sku = currentCart.cart_items.find(
          (item) => item.product_variant.id === productVariantId
        )?.product_variant.sku

        if (!sku) {
          setUpdating(false)
          return
        }
        removeItemMutation.mutate(
          {
            cartId: String(currentCart.id),
            sku
          },
          {
            onSuccess: () => {
              toast.success('Đã xóa khỏi giỏ hàng')
            },
            onError: () => {
              toast.error('Không thể xóa sản phẩm')
            },
            onSettled: () => setUpdating(false)
          }
        )
      } else {
        removeFromLocalCart(productVariantId)
        toast.success('Đã xóa khỏi giỏ hàng')
      }
    },
    [
      currentCart,
      isSignedIn,
      removeFromLocalCart,
      removeItemMutation,
      setUpdating
    ]
  )

  // Clear cart
  const clearCart = useCallback(() => {
    clearLocalCart()
    if (isSignedIn) {
      setServerCart(null)
    }
  }, [clearLocalCart, isSignedIn, setServerCart])

  // Set cart (for optimistic updates)
  const setCart = useCallback(
    (cart: Cart) => {
      if (isSignedIn) {
        setServerCart(cart)
      }
    },
    [isSignedIn, setServerCart]
  )

  return {
    // State
    cart: currentCart,
    cartItems: currentCart.cart_items,
    itemCount: currentCart.cart_items.length,
    isLoading: cartQuery.isLoading,
    isUpdating:
      isUpdating ||
      addItemMutation.isPending ||
      updateQuantityMutation.isPending ||
      removeItemMutation.isPending,
    // Actions
    addToCart,
    addProductToCart,
    updateCartQuantity,
    updateCartQuantityOptimistic,
    removeFromCart,
    clearCart,
    setCart,
    refetchCart
  }
}
