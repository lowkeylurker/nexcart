import z from 'zod'

export const SessionSchema = z.object({
  user_id: z.number().int(),
  refresh_token: z.string().min(1),
  is_revoked: z.boolean().default(false),
  expired_at: z.date()
})

export type SessionSchemaType = z.infer<typeof SessionSchema>
