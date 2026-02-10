import { SetMetadata } from '@nestjs/common'

import { Role } from '~/common/constants/roles.enum'

export const ROLES_KEY = 'roles'

/**
 * Decorator to specify which roles can access a route
 *
 * @param roles - Array of roles that can access the route
 * @example
 * // Single role
 * @Roles(Role.ADMIN)
 *
 * // Multiple roles
 * @Roles(Role.SELLER, Role.ADMIN)
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles)
