'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import http from '@/lib/http'
import type { User } from '@/types/entities/user'

export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const response = await http.put<User>('/users/profile', data, {
        credentials: 'include'
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await http.post<User>('/users/upload-avatar', formData, {
        credentials: 'include'
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    }
  })
}
