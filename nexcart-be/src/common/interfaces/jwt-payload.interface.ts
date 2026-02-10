import { Role } from '@prisma/client'

export interface JwtPayload {
  sub: string
  email: string
  role: Role
}

/**
 * Client-side JWT payload used for access tokens
 */
export interface ClientJwtPayload {
  sub: string
  email: string
  role: Role
}
