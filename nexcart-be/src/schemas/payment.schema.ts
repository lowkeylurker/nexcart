import { PaymentMethod } from '@prisma/client'
import z from 'zod'

export const PaymentSchema = z.object({
  order_id: z.number().int(),
  method: z.nativeEnum(PaymentMethod),
  status: z.string().min(1),
  paid_at: z.date()
})

export type PaymentSchemaType = z.infer<typeof PaymentSchema>
