import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createAddressApi,
  CreateAddressPayload,
  deleteAddressApi,
  getAddressesApi,
  setDefaultAddressApi,
  updateAddressApi
} from './address.service'

export const addressKeys = {
  all: ['addresses'] as const,
  list: () => [...addressKeys.all, 'list'] as const
}

export const useAddressesQuery = (enabled = true) =>
  useQuery({
    queryKey: addressKeys.list(),
    queryFn: () => getAddressesApi(),
    enabled
  })

export const useCreateAddressMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createAddressApi,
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
