import z from 'zod'

export const ShopProductVariantSchema = z.object({
  product_variant_id: z.number().int(),
  shop_id: z.number().int(),
  stock_quantity: z.number().int().min(1)
})

export const PreRepoShopProductVariantSchema = z.object({
  product_variant_sku: z.string().min(1),
  shop_id: z.number().int(),
  stock_quantity: z.number().int().min(1)
})

export type ShopProductVariantSchemaType = z.infer<
  typeof ShopProductVariantSchema
>

export type PreRepoShopProductVariantSchemaType = z.infer<
  typeof PreRepoShopProductVariantSchema
>
