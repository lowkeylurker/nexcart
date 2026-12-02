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
import type {
  CartProductVariant,
  Product,
  ProductListItem
} from '@/types/entities/product'

function getServerCartId(cart: Cart): string {
  return cart.serverId || String(cart.id)
}

function getItemStock(variant: Cart['cart_items'][number]['product_variant']): number {
  return (
    variant.stock ??
    variant.shop_product_variants?.reduce(
      (sum: number, spv: { stock_quantity: number }) =>
        sum + spv.stock_quantity,
      0
    ) ??
    999
  )
}

/**
 * Canonical hook for buyer Cart operations across storefront components.
 */
export function useCart() {
  const queryClient = useQueryClient()
  const { isSignedIn, user } = useAuth()
  const buyerId = user?.id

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

  const refetchCart = useCallback(async () => {
    if (!isSignedIn) return localCart
    const result = await cartQuery.refetch()
    if (result.isError || !result.data) return null
    return mapApiCartToStore(result.data)
  }, [isSignedIn, localCart, cartQuery.refetch])

  const addToCart = useCallback(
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
      isSignedIn,
      addItemMutation,
      addToLocalCart,
      buyerId,
      setServerCart,
      setUpdating
    ]
  )

  const addProductToCart = useCallback(
    (
      product: Product | ProductListItem,
      productVariantId: number,
      quantity: number
    ) => {
      const productVariant = product.product_variants.find(
        (pv) => pv.id === productVariantId
      )
      if (!productVariant) {
        toast.error('Không tìm thấy phiên bản sản phẩm')
        return
      }

      if (isSignedIn) {
        setUpdating(true)
        addItemMutation.mutate(
          {
            productId: String(product.id),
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
        const {
          category: _cat,
          brand: _brand,
          product_variants: _pvs,
          ...restProduct
        } = product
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
      addItemMutation,
      addToLocalCart,
      buyerId,
      setServerCart,
      setUpdating
    ]
  )

  const updateCartQuantity = useCallback(
    async (sku: string, quantity: number) => {
      if (!isSignedIn || !currentCart.serverId) return false

      setUpdating(true)
      try {
        await updateQuantityMutation.mutateAsync({
          cartId: getServerCartId(currentCart),
          sku,
          quantity
        })
        return true
      } catch (error) {
        await queryClient.invalidateQueries({
          queryKey: cartKeys.detail(buyerId)
        })
        toast.error(
          error instanceof Error ? error.message : 'Không thể cập nhật số lượng'
        )
        return false
      } finally {
        setUpdating(false)
      }
    },
    [
      buyerId,
      currentCart,
      isSignedIn,
      queryClient,
      setUpdating,
      updateQuantityMutation
    ]
  )

  const updateCartQuantityOptimistic = useCallback(
    (
      productVariantId: number,
      increment: boolean
    ): { cart: Cart; changedItem: CartItem | null } => {
      const cloneCart = cloneDeep(currentCart)!
      let changedCartItem: CartItem | null = null

      cloneCart.cart_items = cloneCart.cart_items.map((item) => {
        const { product_variant, quantity } = item
        if (product_variant.id === productVariantId) {
          const updated = cloneDeep(item)
          const totalStock = getItemStock(product_variant)
          if (increment) {
            if (quantity < totalStock) {
              updated.quantity = quantity + 1
            }
          } else if (quantity > 1) {
            updated.quantity = quantity - 1
          }
          changedCartItem = updated
          return updated
        }
        return item
      })

      if (!isSignedIn) {
        const current = localCart.cart_items.find(
          (item) => item.product_variant.id === productVariantId
        )
        if (current) {
          if (increment) {
            updateLocalCartQuantity(productVariantId, current.quantity + 1)
          } else if (current.quantity > 1) {
            updateLocalCartQuantity(productVariantId, current.quantity - 1)
          }
        }
      }

      return { cart: cloneCart, changedItem: changedCartItem }
    },
    [currentCart, isSignedIn, localCart, updateLocalCartQuantity]
  )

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
        setUpdating(true)
        removeItemMutation.mutate(
          {
            cartId: getServerCartId(currentCart),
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

  const clearCart = useCallback(() => {
    clearLocalCart()
    if (isSignedIn) {
      setServerCart(null, buyerId)
    }
  }, [buyerId, clearLocalCart, isSignedIn, setServerCart])

  const setCart = useCallback(
    (cart: Cart) => {
      if (isSignedIn) {
        setServerCart(cart, buyerId)
      }
    },
    [buyerId, isSignedIn, setServerCart]
  )

  return {
    cart: currentCart,
    cartItems: currentCart.cart_items,
    itemCount: currentCart.cart_items.length,
    isLoading: cartQuery.isLoading,
    isUpdating:
      isUpdating ||
      addItemMutation.isPending ||
      updateQuantityMutation.isPending ||
      removeItemMutation.isPending,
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
