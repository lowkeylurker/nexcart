import z from 'zod'

export const SellerSchema = z.object({
  user_id: z.number().int(),
  name: z.string().min(1),
  cover_photo: z.string(),
  score: z.number().int(),
  founded_date: z.date(),
  description: z.string(),
  facebook_link: z.string(),
  instagram_link: z.string(),
  twitter_link: z.string()
})

export type SellerSchemaType = z.infer<typeof SellerSchema>
