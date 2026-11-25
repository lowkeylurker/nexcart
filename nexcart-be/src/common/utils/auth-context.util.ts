import { ForbiddenException } from '@nestjs/common'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'

export function requireClerkId(user?: AuthenticatedUser): string {
  if (!user?.clerkId) {
    throw new ForbiddenException('User not authenticated')
  }
  return user.clerkId
}

export function requireUserId(user?: AuthenticatedUser): string {
  if (!user?.userId) {
    throw new ForbiddenException('User profile not synchronized')
  }
  return user.userId
}
