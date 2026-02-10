import { CouponType } from '@prisma/client'
import z from 'zod'

export const CouponSchema = z.object({
  code: z.string().min(1),
  type: z.nativeEnum(CouponType),
  value: z.number().int(),
  quantity: z.number().int(),
  min_price: z.number().int().min(0),
  max_discount: z.number().min(0),
  start_date: z.date(),
  end_date: z.date(),
  is_active: z.boolean().default(true),
  deleted_at: z.date(),
  seller_id: z.number().int()
})

export type CouponSchemaType = z.infer<typeof CouponSchema>
