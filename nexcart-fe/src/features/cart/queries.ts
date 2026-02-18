import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addCartItemApi,
  deleteCartItemApi,
  getCartApi,
  updateCartItemQuantityApi
} from './cart.service'

export const cartKeys = {
  all: ['cart'] as const,
  detail: () => [...cartKeys.all, 'detail'] as const
}

export const useCartQuery = (enabled = true) =>
  useQuery({
    queryKey: cartKeys.detail(),
    queryFn: () => getCartApi(),
    enabled
  })

export const useAddCartItemMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: addCartItemApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() })
    }
  })
}

export const useUpdateCartItemQuantityMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCartItemQuantityApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() })
    }
  })
}

export const useDeleteCartItemMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteCartItemApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() })
    }
  })
}
