import z from 'zod'

export const ProductSpecificationSchema = z
  .object({
    field: z.string().min(1),
    content: z.string().min(1)
  })
  .strip()

export type ProductSpecificationSchemaType = z.infer<
  typeof ProductSpecificationSchema
>
