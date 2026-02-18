import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  deleteNotificationApi,
  getNotificationListApi,
  markNotificationAsReadApi
} from './notification.service'

export const notificationKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationKeys.all, 'list'] as const
}

export const useNotificationsQuery = () =>
  useQuery({
    queryKey: notificationKeys.list(),
    queryFn: () => getNotificationListApi()
  })

export const useMarkNotificationReadMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => markNotificationAsReadApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
    }
  })
}

export const useDeleteNotificationMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteNotificationApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
    }
  })
}
