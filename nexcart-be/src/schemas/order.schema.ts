import { OrderStatus, ShippingMethod } from '@prisma/client'
import z from 'zod'

export const OrderSchema = z.object({
  order_code: z.string().min(1),
  final_price: z.number().int().min(0),
  status: z.nativeEnum(OrderStatus),
  note: z.string().nullable(),
  shipping_fee: z.number().min(0),
  shipping_method: z.nativeEnum(ShippingMethod),
  buyer_id: z.number().int(),
  buyer_address_id: z.number().int(),
  seller_id: z.number().int(),
  coupon_id: z.number().int().nullable(),
  shop_id: z.number().int()
})

export type OrderSchemaType = z.infer<typeof OrderSchema>
