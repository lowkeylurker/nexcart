import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addOrderApi,
  clusterOrdersApi,
  createMomoPaymentApi,
  getOrderByNumberApi,
  getOrdersApi,
  placeOrderApi,
  updateOrderStatusApi,
  type AddOrderPayload,
  type ClusterOrderPayload,
  type PlaceOrderPayload
} from './order.service'

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (orderNumber?: string) =>
    [...orderKeys.all, 'detail', orderNumber ?? 'unknown'] as const,
  cluster: () => [...orderKeys.all, 'cluster'] as const
}

export const useOrdersQuery = () =>
  useQuery({
    queryKey: orderKeys.list(),
    queryFn: () => getOrdersApi()
  })

export const useOrderByNumberQuery = (orderNumber?: string) =>
  useQuery({
    queryKey: orderKeys.detail(orderNumber),
    queryFn: () => getOrderByNumberApi(String(orderNumber)),
    enabled: !!orderNumber
  })

import { cartKeys } from '@/features/cart/queries'

export const usePlaceOrderMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: PlaceOrderPayload) => placeOrderApi(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.list() })
      queryClient.invalidateQueries({ queryKey: cartKeys.all })
    }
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
      queryClient.invalidateQueries({ queryKey: orderKeys.list() })
    }
  })
}

export const useUpdateOrderStatusMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateOrderStatusApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.list() })
    }
  })
}

export const useCreateMomoPaymentMutation = () =>
  useMutation({
    mutationFn: (data: AddOrderPayload[]) => createMomoPaymentApi(data)
  })
