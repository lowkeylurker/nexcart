import { Role, UserStatus } from '@prisma/client'
import z from 'zod'

import { EMAIL_RULE } from '~/common/utils/validators'

export const UserSchema = z
  .object({
    email: z.string().min(1).regex(EMAIL_RULE),
    password: z.string().min(1),
    phone: z.string().optional().nullable(),
    avatar: z.string().optional().nullable(),
    role: z.nativeEnum(Role).default(Role.BUYER),
    status: z.nativeEnum(UserStatus),
    verify_token: z.string().nullable()
  })
  .strip()

export type UserSchemaType = z.infer<typeof UserSchema>
