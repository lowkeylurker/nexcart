import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createAddressApi, getAddressesApi } from './address.service'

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
