'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useApiClient } from '@/lib/api-client'
import type { User } from '@/types/entities/user'

/**
 * Hook to update user profile.
 */
export function useUpdateUser() {
  const api = useApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: FormData | Record<string, unknown>) =>
      api.put<User>('/users/me', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}
