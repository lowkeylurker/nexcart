import z from 'zod'

export const ReviewSchema = z.object({
  product_variant_id: z.number().int(),
  buyer_id: z.number().int(),

  rating: z.number().int().min(1).max(5),
  content: z.string()
})

export type ReviewSchemaType = z.infer<typeof ReviewSchema>
