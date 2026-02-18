import { useQuery } from '@tanstack/react-query'

import { getCategoriesApi, getCategoriesBySlugApi } from './category.service'

export const categoryKeys = {
  all: ['categories'] as const,
  list: () => [...categoryKeys.all, 'list'] as const,
  detail: (slug: string | undefined) =>
    [...categoryKeys.all, 'detail', slug ?? 'unknown'] as const
}

export const useCategoriesQuery = () =>
  useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () => getCategoriesApi()
  })

export const useCategoryBySlugQuery = (slug?: string) =>
  useQuery({
    queryKey: categoryKeys.detail(slug),
    queryFn: () => getCategoriesBySlugApi(String(slug)),
    enabled: !!slug
  })
