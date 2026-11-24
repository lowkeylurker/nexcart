import { Role } from '@prisma/client'

export interface AuthenticatedUser {
  clerkId: string
  userId: string | null
  sub: string | null
  email: string
  firstName?: string
  lastName?: string
  avatar?: string
  role: Role
  buyerId?: string | null
  sellerId?: string | null
}
