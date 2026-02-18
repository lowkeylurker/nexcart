import http from '@/lib/http'
import { Notification } from '@/types/entities/notification'

export const NOTIFICATION_API_PREFIX = '/notifications'

export const getNotificationListApi = async () => {
  const response = await http.get<{ message: string; data: Notification[] }>(
    NOTIFICATION_API_PREFIX,
    {
      credentials: 'include'
    }
  )
  return response.data.data
}

export const markNotificationAsReadApi = async (id: string) => {
  const response = await http.patch(
    `${NOTIFICATION_API_PREFIX}/${id}/read`,
    {},
    {
      credentials: 'include'
    }
  )
  return response.data
}

export const deleteNotificationApi = async (id: string) => {
  const response = await http.delete(`${NOTIFICATION_API_PREFIX}/${id}`, {
    credentials: 'include'
  })
  return response.data
}
