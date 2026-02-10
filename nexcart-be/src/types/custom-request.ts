import { Request } from 'express'

import { ClerkUser } from '@/modules/iam/infrastructure/decorators/current-user.decorator'

export type CustomRequest = Request & {
  user: ClerkUser
  customQuery: Record<string, any>
  cookies: {
    access_token: string
    session_id: string
  }
}
