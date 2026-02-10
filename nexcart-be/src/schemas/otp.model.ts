import z from 'zod'

import { EMAIL_RULE } from '~/common/utils/validators'

export const OtpSchema = z.object({
  email: z.string().min(1).regex(EMAIL_RULE),
  code: z.string().min(1),
  expired_at: z.date()
})

export type OtpSchemaType = z.infer<typeof OtpSchema>
