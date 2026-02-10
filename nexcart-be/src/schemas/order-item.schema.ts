import z from 'zod'

export const OrderItemSchema = z.object({
  product_variant_id: z.number().int(),
  // order_id: z.number().int(),
  coupon_id: z.number().int().nullable(),
  quantity: z.number().int().min(1),
  price_at_purchase: z.number().int().min(1000)
})

export type OrderItemSchemaType = z.infer<typeof OrderItemSchema>
