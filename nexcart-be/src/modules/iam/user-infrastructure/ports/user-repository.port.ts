import { Role } from '@prisma/client'

import { NotificationPreferences } from '../../user-application/dtos/commands/update-user-settings.command'
import { User } from '../../user-domain/aggregates/user.aggregate'

export interface AuthUserContext {
  userId: string
  role: Role
  buyerId: string | null
}

export interface ListUsersParams {
  role?: Role
  search?: string
  page: number
  limit: number
}

export interface AdminUserSummary {
  id: string
  clerkId: string
  email: string
  name: string | null
  phone: string | null
  avatar: string | null
  role: Role
  createdAt: Date
  orderCount: number
}

export interface IUserRepository {
  save(user: User): Promise<User>
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  findByClerkId(clerkId: string): Promise<User | null>
  findAuthContextByClerkId(clerkId: string): Promise<AuthUserContext | null>
  ensureBuyerAccount(params: {
    clerkId: string
    email: string
    name: string
    avatar: string | null
    role: Role
  }): Promise<AuthUserContext>
  findManyPaginated(
    params: ListUsersParams
  ): Promise<{ users: AdminUserSummary[]; total: number }>
  updateRole(userId: string, role: Role): Promise<AdminUserSummary | null>
  getNotificationPreferences(userId: string): Promise<NotificationPreferences>
  updateNotificationPreferences(
    userId: string,
    preferences: NotificationPreferences
  ): Promise<void>
}
