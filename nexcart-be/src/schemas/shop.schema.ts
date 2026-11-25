import { ShopStatus } from '@prisma/client'
import z from 'zod'

export const ShopSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  phone: z.string().min(1),
  status: z.nativeEnum(ShopStatus)
})

export type ShopSchemaType = z.infer<typeof ShopSchema>
