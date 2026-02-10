import { AddressLabel } from '@prisma/client'
import z from 'zod'

export const AddressSchema = z.object({
  buyer_id: z.number().int(),
  label: z.nativeEnum(AddressLabel).default(AddressLabel.HOME),
  province_id: z.number().int().min(1),
  district_id: z.number().int().min(1),
  ward_code: z.string().min(1),
  address: z.string().min(1),
  is_default: z.boolean().default(false)
})

export type AddressSchemaType = z.infer<typeof AddressSchema>
