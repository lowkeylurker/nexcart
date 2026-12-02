import { useQuery } from '@tanstack/react-query'

import { getBrandsApi } from './brand.service'

export const brandKeys = {
  all: ['brands'] as const,
  list: () => [...brandKeys.all, 'list'] as const
}

export const useBrandsQuery = () =>
  useQuery({
    queryKey: brandKeys.list(),
    queryFn: () => getBrandsApi()
  })

export const useCategoryBrandsQuery = (categoryId?: number) =>
  useQuery({
    queryKey: [...brandKeys.list(), categoryId],
    queryFn: () => getBrandsApi(categoryId),
    enabled: categoryId !== undefined
  })
