import { NotificationPreferences } from '../../user-application/dtos/commands/update-user-settings.command'
import { User } from '../../user-domain/aggregates/user.aggregate'

export interface IUserRepository {
  save(user: User): Promise<User>
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  findByClerkId(clerkId: string): Promise<User | null>
  getNotificationPreferences(userId: string): Promise<NotificationPreferences>
  updateNotificationPreferences(
    userId: string,
    preferences: NotificationPreferences
  ): Promise<void>
}
