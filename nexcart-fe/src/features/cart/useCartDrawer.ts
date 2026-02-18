'use client'

import { useQueryClient } from '@tanstack/react-query'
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
import { useUIStore, useCartStore, mapApiCartToStore } from '@/stores'
import type { CartProductVariant } from '@/types/entities/product'

/**
 * Hook for Cart Drawer logic
 * Handles both server cart (authenticated) and local cart (guest)
 */
export function useCartDrawer() {
  const queryClient = useQueryClient()
  const { isSignedIn } = useAuth()

  // UI Store - drawer visibility
  const { isCartDrawerOpen, openCartDrawer, closeCartDrawer } = useUIStore()

  // Cart Store - local cart for guests
  const {
    localCart,
    serverCart,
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

  // Mutations
  const addItemMutation = useAddCartItemMutation()
  const updateQuantityMutation = useUpdateCartItemQuantityMutation()
  const removeItemMutation = useDeleteCartItemMutation()

  // Get current cart based on auth status
  const currentCart = getCart(!!isSignedIn)

  // Actions
  const addItem = useCallback(
    (productVariant: CartProductVariant, quantity: number) => {
      if (isSignedIn && currentCart) {
        setUpdating(true)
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
      addItemMutation,
      addToLocalCart,
      currentCart,
      isSignedIn,
      setServerCart,
      setUpdating
    ]
  )

  const updateQuantity = useCallback(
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

  const removeItem = useCallback(
    (productVariantId: number) => {
      if (isSignedIn && currentCart) {
        setUpdating(true)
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

  // Sync local cart to server on login
  const syncLocalCartToServer = useCallback(async () => {
    if (isSignedIn && localCart.cart_items.length > 0 && serverCart) {
      for (const item of localCart.cart_items) {
        await addItemMutation.mutateAsync({
          cart_id: serverCart.id,
          product_variant_id: item.product_variant.id,
          quantity: item.quantity
        })
      }
      clearLocalCart()
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() })
    }
  }, [
    addItemMutation,
    clearLocalCart,
    isSignedIn,
    localCart,
    queryClient,
    serverCart
  ])

  // Auto-sync on login
  useEffect(() => {
    if (isSignedIn && localCart.cart_items.length > 0 && serverCart?.id) {
      syncLocalCartToServer()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, serverCart?.id])

  return {
    // State
    isOpen: isCartDrawerOpen,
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
    open: openCartDrawer,
    close: closeCartDrawer,
    addItem,
    updateQuantity,
    removeItem
  }
}
