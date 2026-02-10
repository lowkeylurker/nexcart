import z from 'zod'

export const CartItemSchema = z.object({
  cart_id: z.number().int(),
  product_variant_id: z.number().int(),
  quantity: z.number().int().min(1)
})

export type CartItemSchemaType = z.infer<typeof CartItemSchema>
