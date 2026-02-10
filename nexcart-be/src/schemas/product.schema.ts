import z from 'zod'

export const ProductSchema = z
  .object({
    sku: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
    thumbnail_url: z.string().min(1),
    rating: z.number().default(0),
    sold: z.number().int().default(0),
    slug: z.string().min(1),
    seller_id: z.number().int(),
    category_id: z.number().int(),
    brand_id: z.number().int()
  })
  .strip()

export type ProductSchemaType = z.infer<typeof ProductSchema>
