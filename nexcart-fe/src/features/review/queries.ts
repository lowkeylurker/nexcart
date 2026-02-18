import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { addReviewApi, getReviewsByProductIdApi } from './review.service'

export const reviewKeys = {
  all: ['reviews'] as const,
  list: (productId?: number, searchPath?: string) =>
    [
      ...reviewKeys.all,
      'list',
      productId ?? 'unknown',
      searchPath ?? ''
    ] as const
}

export const useReviewsByProductIdQuery = (
  productId?: number,
  searchPath = ''
) =>
  useQuery({
    queryKey: reviewKeys.list(productId, searchPath),
    queryFn: () => getReviewsByProductIdApi(Number(productId), searchPath),
    enabled: !!productId
  })

export const useAddReviewMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: addReviewApi,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: reviewKeys.list(variables.productId)
      })
    }
  })
}
