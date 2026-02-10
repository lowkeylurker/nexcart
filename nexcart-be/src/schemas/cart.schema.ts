import z from 'zod'

export const CartSchema = z.object({
  buyer_id: z.number().int()
})

export type CartSchemaType = z.infer<typeof CartSchema>
