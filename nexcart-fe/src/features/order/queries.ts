import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addOrderApi,
  clusterOrdersApi,
  createMomoPaymentApi,
  getOrderByNumberApi,
  getOrdersApi,
  updateOrderStatusApi,
  type AddOrderPayload,
  type ClusterOrderPayload
} from './order.service'

import { useAuth } from '@/providers/AuthProvider'

export const orderKeys = {
  all: ['orders'] as const,
  list: (buyerId?: string) => [...orderKeys.all, 'list', buyerId] as const,
  detail: (buyerId?: string, orderNumber?: string) =>
    [...orderKeys.all, 'detail', buyerId, orderNumber] as const,
  cluster: () => [...orderKeys.all, 'cluster'] as const
}

export const useOrdersQuery = () => {
  const { user, getToken } = useAuth()
  return useQuery({
    queryKey: orderKeys.list(user?.id),
    queryFn: async ({ signal }) => {
      const token = await getToken()
      if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
      return getOrdersApi(token, signal)
    },
    enabled: !!user
  })
}

export const useOrderByNumberQuery = (orderNumber?: string) => {
  const { user, getToken } = useAuth()
  return useQuery({
    queryKey: orderKeys.detail(user?.id, orderNumber),
    queryFn: async ({ signal }) => {
      const token = await getToken()
      if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
      return getOrderByNumberApi(orderNumber!, token, signal)
    },
    enabled: !!user && !!orderNumber,
    staleTime: 0
  })
}

export const useClusterOrdersMutation = () =>
  useMutation({
    mutationFn: (data: ClusterOrderPayload) => clusterOrdersApi(data)
  })

export const useAddOrderMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: AddOrderPayload) => addOrderApi(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all })
    }
  })
}

export const useUpdateOrderStatusMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateOrderStatusApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all })
    }
  })
}

export const useCreateMomoPaymentMutation = () =>
  useMutation({
    mutationFn: (data: AddOrderPayload[]) => createMomoPaymentApi(data)
  })
