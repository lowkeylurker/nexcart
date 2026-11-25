import { NotificationType } from '../enums/notification-type'

export interface Notification {
  id: string | number
  userId?: string
  sender_id?: number
  receiver_id?: number
  type: NotificationType
  title?: string
  message?: string
  content?: string
  isRead?: boolean
  read_at?: Date | string | null
  createdAt?: Date | string
  created_at?: Date | string
}
