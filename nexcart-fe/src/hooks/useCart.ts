'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { cloneDeep } from 'lodash'
import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'

import {
  getCartApi,
  addCartItemApi,
  updateCartItemQuantityApi,
  deleteCartItemApi
} from '@/apis/cart.api'
import { useAuth } from '@/providers/AuthProvider'
import { useCartStore, mapApiCartToStore } from '@/stores'
import type { Cart, CartItem } from '@/stores/useCartStore'
import type { CartProductVariant, Product } from '@/types/entities/product'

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

  // Refetch cart (for server-side cart)
  const refetchCart = useCallback(() => {
    if (isSignedIn) {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    }
  }, [isSignedIn, queryClient])

  // Add item to cart
  const addToCart = useCallback(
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

  // Add item from product (helper for product pages)
  const addProductToCart = useCallback(
    (product: Product, productVariantId: number, quantity: number) => {
      const productVariant = product.product_variants.find(
        (pv) => pv.id === productVariantId
      )!

      if (isSignedIn && currentCart) {
        addItemMutation.mutate({
          cart_id: currentCart.id,
          product_variant_id: productVariantId,
          quantity
        })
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
    [isSignedIn, currentCart, addItemMutation, addToLocalCart]
  )

  // Update cart quantity
  const updateCartQuantity = useCallback(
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
              product_variant.shopProductVariants?.reduce(
                (sum: number, spv: { stockQuantity: number }) =>
                  sum + spv.stockQuantity,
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
