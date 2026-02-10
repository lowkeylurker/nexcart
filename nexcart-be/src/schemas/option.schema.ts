import z from 'zod'

export const OptionSchema = z.object({
  name: z.string().min(1)
})

export type OptionSchemaType = z.infer<typeof OptionSchema>
