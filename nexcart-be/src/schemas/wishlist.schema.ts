import z from 'zod'

export const WishListSchema = z.object({
  buyer_id: z.number().int(),
  product_variant_id: z.number().int()
})

export type WishListSchemaType = z.infer<typeof WishListSchema>
