import { useQuery } from '@tanstack/react-query'

import { getStoreProfileApi } from './shop.service'

export const shopKeys = {
  all: ['store'] as const,
  profile: () => [...shopKeys.all, 'profile'] as const
}

export const useStoreProfileQuery = () =>
  useQuery({
    queryKey: shopKeys.profile(),
    queryFn: () => getStoreProfileApi()
  })
