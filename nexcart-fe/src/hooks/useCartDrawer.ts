'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'

import {
  getCartApi,
  addCartItemApi,
  updateCartItemQuantityApi,
  deleteCartItemApi
} from '@/apis/cart.api'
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
  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: getCartApi,
    enabled: !!isSignedIn,
    staleTime: 1000 * 60 * 5 // 5 minutes
  })

  // Sync server cart to store
  useEffect(() => {
    if (cartQuery.data && isSignedIn) {
      setServerCart(mapApiCartToStore(cartQuery.data))
    }
  }, [cartQuery.data, isSignedIn, setServerCart])

  // Add item mutation
  const addItemMutation = useMutation({
    mutationFn: addCartItemApi,
    onMutate: () => setUpdating(true),
    onSuccess: (data) => {
      if (data) {
        setServerCart(mapApiCartToStore(data))
        queryClient.invalidateQueries({ queryKey: ['cart'] })
      }
      toast.success('Đã thêm vào giỏ hàng!')
    },
    onError: () => {
      toast.error('Không thể thêm vào giỏ hàng')
    },
    onSettled: () => setUpdating(false)
  })

  // Update quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: updateCartItemQuantityApi,
    onMutate: () => setUpdating(true),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
    onError: () => {
      toast.error('Không thể cập nhật số lượng')
    },
    onSettled: () => setUpdating(false)
  })

  // Remove item mutation
  const removeItemMutation = useMutation({
    mutationFn: deleteCartItemApi,
    onMutate: () => setUpdating(true),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      toast.success('Đã xóa khỏi giỏ hàng')
    },
    onError: () => {
      toast.error('Không thể xóa sản phẩm')
    },
    onSettled: () => setUpdating(false)
  })

  // Get current cart based on auth status
  const currentCart = getCart(!!isSignedIn)

  // Actions
  const addItem = useCallback(
    (productVariant: CartProductVariant, quantity: number) => {
      if (isSignedIn && currentCart) {
        addItemMutation.mutate({
          cart_id: currentCart.id,
          product_variant_id: productVariant.id,
          quantity
        })
      } else {
        addToLocalCart({
          product_variant: productVariant,
          quantity
        })
        toast.success('Đã thêm vào giỏ hàng!')
      }
    },
    [isSignedIn, currentCart, addItemMutation, addToLocalCart]
  )

  const updateQuantity = useCallback(
    (productVariantId: number, quantity: number) => {
      if (isSignedIn && currentCart) {
        updateQuantityMutation.mutate({
          cart_id: currentCart.id,
          product_variant_id: productVariantId,
          quantity
        })
      } else {
        updateLocalCartQuantity(productVariantId, quantity)
      }
    },
    [isSignedIn, currentCart, updateQuantityMutation, updateLocalCartQuantity]
  )

  const removeItem = useCallback(
    (productVariantId: number) => {
      if (isSignedIn && currentCart) {
        removeItemMutation.mutate({
          cart_id: currentCart.id,
          product_variant_id: productVariantId
        })
      } else {
        removeFromLocalCart(productVariantId)
        toast.success('Đã xóa khỏi giỏ hàng')
      }
    },
    [isSignedIn, currentCart, removeItemMutation, removeFromLocalCart]
  )

  // Sync local cart to server on login
  const syncLocalCartToServer = useCallback(async () => {
    if (isSignedIn && localCart.cart_items.length > 0 && serverCart) {
      for (const item of localCart.cart_items) {
        await addCartItemApi({
          cart_id: serverCart.id,
          product_variant_id: item.product_variant.id,
          quantity: item.quantity
        })
      }
      clearLocalCart()
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    }
  }, [isSignedIn, localCart, serverCart, clearLocalCart, queryClient])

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
