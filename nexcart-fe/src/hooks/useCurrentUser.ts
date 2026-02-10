'use client'

import { useQuery } from '@tanstack/react-query'
import { useApiClient } from '@/lib/api-client'
import { useAuth } from '@/providers/AuthProvider'
import type { User } from '@/types/entities/user'

/**
 * Hook to get the current user profile from the backend.
 * Uses custom AuthProvider for authentication and fetches user data from the API.
 */
export function useCurrentUser() {
  const { isSignedIn, isLoaded: isAuthLoaded } = useAuth()
  const api = useApiClient()

  const {
    data: user,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => api.get<User>('/users/profile'),
    enabled: isSignedIn === true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false
  })

  return {
    currentUser: user,
    isLoading: !isAuthLoaded || isLoading,
    isSignedIn,
    error,
    refetch
  }
}

/**
 * Hook to update the current user profile.
 */
export function useUpdateUser() {
  const api = useApiClient()
  const { refetch } = useCurrentUser()

  const updateUser = async (data: Partial<User> | FormData) => {
    const result = await api.put<User>('/users/profile', data)
    await refetch()
    return result
  }

  const uploadAvatar = async (data: FormData) => {
    const result = await api.post<User>('/users/upload-avatar', data)
    await refetch()
    return result
  }

  return { updateUser, uploadAvatar }
}
