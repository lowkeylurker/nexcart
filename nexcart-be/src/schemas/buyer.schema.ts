import z from 'zod'

export const BuyerSchema = z
  .object({
    // user_id: z.number().int(),
    name: z.string().min(1),
    date_of_birth: z.date()
    // addresses: z.array(AddressSchema)
  })
  .strip()

export type BuyerSchemaType = z.infer<typeof BuyerSchema>
