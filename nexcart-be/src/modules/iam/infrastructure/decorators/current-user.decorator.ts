import { createParamDecorator, ExecutionContext } from '@nestjs/common'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { CustomRequest } from '~/types/custom-request'

export type ClerkUser = AuthenticatedUser

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const request = ctx.switchToHttp().getRequest<CustomRequest>()
    return request.user
  }
)
