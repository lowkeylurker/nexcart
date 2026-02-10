import z from 'zod'

export const ProductVariantSchema = z
  .object({
    sku: z.string().min(1),
    name: z.string().min(1),
    discount: z.number(),
    price: z.number(),
    image_url: z.string().min(1),
    weight: z.number(),
    length: z.number(),
    width: z.number(),
    height: z.number()
  })
  .strip()

export type ProductVariantSchemaType = z.infer<typeof ProductVariantSchema>
