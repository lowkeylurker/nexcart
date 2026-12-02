import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createAddressApi,
  CreateAddressPayload,
  deleteAddressApi,
  getAddressesApi,
  setDefaultAddressApi,
  updateAddressApi
} from './address.service'

import { useAuth } from '@/providers/AuthProvider'

export const addressKeys = {
  all: ['addresses'] as const,
  list: (buyerId?: string) => [...addressKeys.all, 'list', buyerId] as const
}

export const useAddressesQuery = (enabled = true) => {
  const { user, getToken } = useAuth()
  return useQuery({
    queryKey: addressKeys.list(user?.id),
    queryFn: async ({ signal }) => {
      const token = await getToken()
      if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
      return getAddressesApi(token, signal)
    },
    enabled: enabled && !!user
  })
}

export const useCreateAddressMutation = () => {
  const { getToken } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateAddressPayload) => {
      const token = await getToken()
      if (!token) throw new Error('Phiên đăng nhập đã hết hạn')
      return createAddressApi(data, token)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: addressKeys.all })
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}

export const useUpdateAddressMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CreateAddressPayload }) =>
      updateAddressApi(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: addressKeys.all })
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}

export const useSetDefaultAddressMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => setDefaultAddressApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: addressKeys.all })
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}

export const useDeleteAddressMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteAddressApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: addressKeys.all })
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}
