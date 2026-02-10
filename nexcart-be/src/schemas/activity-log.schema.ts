import { ActivityType } from '@prisma/client'
import z from 'zod'

export const ActivityLogSchema = z.object({
  user_id: z.number().int(),
  action: z.nativeEnum(ActivityType),
  target: z.string(),
  metadata: z.string()
})

export type ActivityLogSchemaType = z.infer<typeof ActivityLogSchema>
