import z from 'zod'

export const BrandSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1)
})

export type BrandSchemaType = z.infer<typeof BrandSchema>
