import z from 'zod'

export const CategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable(),
  thumbnail_url: z.string().nullable(),
  is_leaf: z.boolean(),
  slug: z.string().min(1),
  parent_id: z.number().int()
})

export type CategorySchemaType = z.infer<typeof CategorySchema>
