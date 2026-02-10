/**
 * Role constants for RBAC
 * Maps to Prisma Role enum values
 *
 * @description
 * - BUYER (MEMBER): Default role for buyers/customers
 * - SELLER: Role for shop owners/merchants
 * - ADMIN: Role for platform administrators
 */
export enum Role {
  /** Buyer/Member role - default for new users */
  BUYER = 'BUYER',
  /** Alias for BUYER - used in spec as MEMBER */
  MEMBER = 'BUYER',
  /** Seller role - shop owners */
  SELLER = 'SELLER',
  /** Admin role - platform administrators */
  ADMIN = 'ADMIN'
}

/** Array of all valid roles */
export const ALL_ROLES = [Role.BUYER, Role.SELLER, Role.ADMIN] as const

/** Roles that can access seller features */
export const SELLER_ROLES = [Role.SELLER, Role.ADMIN] as const

/** Roles that can access admin features */
export const ADMIN_ROLES = [Role.ADMIN] as const
