import { Request } from 'express'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'

export type CustomRequest = Request & {
  user?: AuthenticatedUser
  customQuery: Record<string, any>
  cookies: {
    access_token: string
    session_id: string
  }
}
