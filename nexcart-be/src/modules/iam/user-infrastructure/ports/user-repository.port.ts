import { Role } from '@prisma/client'

import { NotificationPreferences } from '../../user-application/dtos/commands/update-user-settings.command'
import { User } from '../../user-domain/aggregates/user.aggregate'

export interface AuthUserContext {
  userId: string
  role: Role
  buyerId: string | null
  sellerId: string | null
}

export interface IUserRepository {
  save(user: User): Promise<User>
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  findByClerkId(clerkId: string): Promise<User | null>
  findAuthContextByClerkId(clerkId: string): Promise<AuthUserContext | null>
  getNotificationPreferences(userId: string): Promise<NotificationPreferences>
  updateNotificationPreferences(
    userId: string,
    preferences: NotificationPreferences
  ): Promise<void>
}
