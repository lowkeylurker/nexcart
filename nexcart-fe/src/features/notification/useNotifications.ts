'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useApiClient } from '@/lib/api-client'
import type { Notification } from '@/types/entities/notification'

/**
 * Hook to get the notification list.
 */
export function useNotifications() {
  const api = useApiClient()

  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<Notification[]>('/notifications')
  })
}

/**
 * Hook to manage new notification state.
 */
export function useHasNewNotification() {
  const queryClient = useQueryClient()

  const hasNewNotification =
    queryClient.getQueryData<boolean>(['hasNewNotification']) ?? false

  const setHasNewNotification = (value: boolean) => {
    queryClient.setQueryData(['hasNewNotification'], value)
  }

  return { hasNewNotification, setHasNewNotification }
}

/**
 * Hook to mark notification as read.
 */
export function useMarkNotificationRead() {
  const api = useApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (notificationId: string) =>
      api.patch<void>(`/notifications/${notificationId}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }
  })
}
