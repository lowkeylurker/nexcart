import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addCartItemApi,
  deleteCartItemApi,
  getCartApi,
  updateCartItemQuantityApi
} from './cart.service'

import { useAuth } from '@/providers/AuthProvider'

export const cartKeys = {
  all: ['cart'] as const,
  detail: (buyerId?: string) => [...cartKeys.all, 'detail', buyerId] as const
}

function useCartToken() {
  const { getToken } = useAuth()
  return async () => {
    const token = await getToken()
    if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
    return token
  }
}

export const useCartQuery = (enabled = true) => {
  const { user } = useAuth()
  const getToken = useCartToken()
  return useQuery({
    queryKey: cartKeys.detail(user?.id),
    queryFn: async ({ signal }) => {
      const token = await getToken()
      const cart = await getCartApi(token, signal)
      if (cart.userId !== user?.id)
        throw new Error('Không thể tải giỏ hàng của tài khoản này')
      return cart
    },
    enabled: enabled && !!user
  })
}

export const useAddCartItemMutation = () => {
  const queryClient = useQueryClient()
  const getToken = useCartToken()

  return useMutation({
    mutationFn: async (data: Parameters<typeof addCartItemApi>[0]) =>
      addCartItemApi(data, await getToken()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    }
  })
}

export const useUpdateCartItemQuantityMutation = () => {
  const queryClient = useQueryClient()
  const getToken = useCartToken()

  return useMutation({
    mutationFn: async (data: Parameters<typeof updateCartItemQuantityApi>[0]) =>
      updateCartItemQuantityApi(data, await getToken()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    }
  })
}

export const useDeleteCartItemMutation = () => {
  const queryClient = useQueryClient()
  const getToken = useCartToken()

  return useMutation({
    mutationFn: async (data: Parameters<typeof deleteCartItemApi>[0]) =>
      deleteCartItemApi(data, await getToken()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    }
  })
}
