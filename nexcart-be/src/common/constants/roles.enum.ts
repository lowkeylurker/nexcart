/**
 * Role constants for RBAC
 * Maps to Prisma Role enum values
 *
 * @description
 * - BUYER (MEMBER): Default role for buyers/customers
 * - ADMIN: Role for shop staff and platform administrators
 */
export enum Role {
  /** Buyer/Member role - default for customers */
  BUYER = 'BUYER',
  /** Alias for BUYER - used in spec as MEMBER */
  MEMBER = 'BUYER',
  /** Admin role - shop staff and platform administrators */
  ADMIN = 'ADMIN'
}

/** Array of all valid roles */
export const ALL_ROLES = [Role.BUYER, Role.ADMIN] as const

/** Roles that can access admin features */
export const ADMIN_ROLES = [Role.ADMIN] as const
