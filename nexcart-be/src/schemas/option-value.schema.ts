import z from 'zod'

export const OptionSchema = z.object({
  option_id: z.number().int(),
  value: z.string().min(1)
})

export type OptionSchemaType = z.infer<typeof OptionSchema>
