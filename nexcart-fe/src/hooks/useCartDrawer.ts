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
 * Hook for Cart Drawer logic synced with BE SKU cart endpoints.
 */
export function useCartDrawer() {
  const queryClient = useQueryClient()
  const { isSignedIn, user } = useAuth()
  const buyerId = user?.id

  const { isCartDrawerOpen, openCartDrawer, closeCartDrawer } = useUIStore()

  const {
    localCart,
    serverCarts,
    setServerCart,
    addToLocalCart,
    updateLocalCartQuantity,
    removeFromLocalCart,
    clearLocalCart,
    getCart,
    isUpdating,
    setUpdating
  } = useCartStore()

  const serverCart = buyerId ? serverCarts[buyerId] : null
  const cartQuery = useCartQuery(!!isSignedIn)

  useEffect(() => {
    if (cartQuery.data && isSignedIn) {
      setServerCart(mapApiCartToStore(cartQuery.data), buyerId)
    }
  }, [buyerId, cartQuery.data, isSignedIn, setServerCart])

  const addItemMutation = useAddCartItemMutation()
  const updateQuantityMutation = useUpdateCartItemQuantityMutation()
  const removeItemMutation = useDeleteCartItemMutation()

  const currentCart = getCart(isSignedIn, buyerId)

  const addItem = useCallback(
    (productVariant: CartProductVariant, quantity: number) => {
      if (isSignedIn) {
        setUpdating(true)
        addItemMutation.mutate(
          {
            productId: String(productVariant.product?.id ?? 0),
            sku: productVariant.sku,
            quantity
          },
          {
            onSuccess: (data) => {
              if (data && data.userId === buyerId) {
                setServerCart(mapApiCartToStore(data), buyerId)
              }
              toast.success('Đã thêm vào giỏ hàng!')
            },
            onError: (err) => {
              toast.error(err?.message || 'Không thể thêm vào giỏ hàng')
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
      isSignedIn,
      buyerId,
      setServerCart,
      setUpdating
    ]
  )

  const updateQuantity = useCallback(
    (productVariantId: number, quantity: number) => {
      if (isSignedIn && currentCart) {
        const target = currentCart.cart_items.find(
          (item) => item.product_variant.id === productVariantId
        )
        if (!target) return

        setUpdating(true)
        updateQuantityMutation.mutate(
          {
            cartId: currentCart.serverId || String(currentCart.id),
            sku: target.product_variant.sku,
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
            cartId: currentCart.serverId || String(currentCart.id),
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

  const syncLocalCartToServer = useCallback(async () => {
    if (isSignedIn && localCart.cart_items.length > 0 && serverCart) {
      for (const item of localCart.cart_items) {
        await addItemMutation.mutateAsync({
          productId: String(item.product_variant.product?.id ?? 0),
          sku: item.product_variant.sku,
          quantity: item.quantity
        })
      }
      clearLocalCart()
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    }
  }, [
    addItemMutation,
    clearLocalCart,
    isSignedIn,
    localCart,
    queryClient,
    serverCart
  ])

  useEffect(() => {
    if (isSignedIn && localCart.cart_items.length > 0 && serverCart?.id) {
      syncLocalCartToServer()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, serverCart?.id])

  return {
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
    open: openCartDrawer,
    close: closeCartDrawer,
    addItem,
    updateQuantity,
    removeItem
  }
}
