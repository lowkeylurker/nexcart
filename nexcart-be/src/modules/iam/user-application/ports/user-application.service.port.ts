import { Role } from '@prisma/client'

import {
  AdminUserSummary,
  ListUsersParams
} from '../../user-infrastructure/ports/user-repository.port'
import { GetUserProfileCommand } from '../dtos/commands/get-user-profile.command'
import { UpdateUserProfileCommand } from '../dtos/commands/update-user-profile.command'
import {
  NotificationPreferences,
  UpdateUserSettingsCommand
} from '../dtos/commands/update-user-settings.command'
import { UploadUserAvatarCommand } from '../dtos/commands/upload-user-avatar.command'
import { BuyerProfileReadModel } from '../dtos/read-models/buyer-profile.read-model'
import { UserReadModel } from '../dtos/read-models/user.read-model'

export interface IUserApplicationService {
  getUserProfile(command: GetUserProfileCommand): Promise<BuyerProfileReadModel>
  updateUserProfile(command: UpdateUserProfileCommand): Promise<UserReadModel>
  uploadUserAvatar(command: UploadUserAvatarCommand): Promise<UserReadModel>
  updateUserSettings(
    command: UpdateUserSettingsCommand
  ): Promise<NotificationPreferences>
  listUsers(
    params: ListUsersParams
  ): Promise<{ users: AdminUserSummary[]; total: number }>
  updateUserRole(userId: string, role: Role): Promise<AdminUserSummary>
  getUserById(userId: string): Promise<UserReadModel>
}
