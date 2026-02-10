import { createParamDecorator, ExecutionContext } from '@nestjs/common'

import { CustomRequest } from '@/types/custom-request'

export interface ClerkUser {
  clerkId: string
  sub?: string
  email: string
  firstName?: string
  lastName?: string
  avatar?: string
  role: string
}

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ClerkUser => {
    const request = ctx.switchToHttp().getRequest<CustomRequest>()
    return request.user
  }
)
