import { NotificationType } from '@prisma/client'
import z from 'zod'

export const NotificationSchema = z.object({
  userId: z.string().uuid(),
  type: z.nativeEnum(NotificationType),
  title: z.string(),
  message: z.string(),
  data: z.record(z.any()).optional(),
  isRead: z.boolean().default(false)
})

export type NotificationSchemaType = z.infer<typeof NotificationSchema>
