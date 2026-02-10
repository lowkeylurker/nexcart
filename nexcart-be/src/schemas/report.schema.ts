import { ReportReason } from '@prisma/client'
import z from 'zod'

export const ReportSchema = z.object({
  sender_id: z.number().int(),
  receiver_id: z.number().int(),
  reason: z.nativeEnum(ReportReason),
  content: z.string()
})

export type ReportSchemaType = z.infer<typeof ReportSchema>
