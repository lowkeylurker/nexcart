import { useMutation } from '@tanstack/react-query'

import { createAddressApi } from './address.service'

export const addressKeys = {
  all: ['addresses'] as const
}

export const useCreateAddressMutation = () =>
  useMutation({
    mutationFn: createAddressApi
  })
