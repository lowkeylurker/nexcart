import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { Role } from '~/common/constants/roles.enum'
import { ROLES_KEY } from '~/common/decorators/roles.decorator'
import { UserRepository } from '~/modules/iam/user-infrastructure/repositories/user.repository'
import { CustomRequest } from '~/types/custom-request'

/**
 * Guard that checks if the user has the required role(s) to access a route
 *
 * @description
 * This guard should be used after AuthGuard to ensure the user is authenticated.
 * It retrieves the required roles from the @Roles decorator and checks if the
 * user's role matches any of them.
 *
 * @throws ForbiddenException if user doesn't have required role
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly userRepository: UserRepository
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get required roles from decorator metadata
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    // If no roles are required, allow access (public or auth-only route)
    if (!requiredRoles || requiredRoles.length === 0) {
      return true
    }

    const request: CustomRequest = context.switchToHttp().getRequest()
    const user = request.user

    // User must be authenticated (ClerkAuthGuard should have run first)
    if (!user || !user.clerkId) {
      throw new ForbiddenException('User not authenticated')
    }

    // Fetch the user from database by clerkId to get their authoritative role
    const existingUser = await this.userRepository.findByClerkId(user.clerkId)

    if (!existingUser) {
      throw new ForbiddenException('User not found')
    }

    const userRole = existingUser.getRole()?.getValue()

    // Check if user's role matches any of the required roles
    const hasRole = requiredRoles.some((role) => role === userRole)

    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required roles: ${requiredRoles.join(', ')}. Your role: ${userRole}`
      )
    }

    return true
  }
}
