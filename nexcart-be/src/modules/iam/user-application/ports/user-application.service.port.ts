import { GetUserProfileCommand } from '../dtos/commands/get-user-profile.command'
import { UpdateUserProfileCommand } from '../dtos/commands/update-user-profile.command'
import {
  NotificationPreferences,
  UpdateUserSettingsCommand
} from '../dtos/commands/update-user-settings.command'
import { UploadUserAvatarCommand } from '../dtos/commands/upload-user-avatar.command'
import { BuyerProfileReadModel } from '../dtos/read-models/buyer-profile.read-model'
import { SellerProfileReadModel } from '../dtos/read-models/seller-profile.read-model'
import { UserReadModel } from '../dtos/read-models/user.read-model'

export interface IUserApplicationService {
  getUserProfile(
    command: GetUserProfileCommand
  ): Promise<BuyerProfileReadModel | SellerProfileReadModel>
  updateUserProfile(command: UpdateUserProfileCommand): Promise<UserReadModel>
  uploadUserAvatar(command: UploadUserAvatarCommand): Promise<UserReadModel>
  getPublicSellerProfile(sellerId: string): Promise<SellerProfileReadModel>
  updateUserSettings(
    command: UpdateUserSettingsCommand
  ): Promise<NotificationPreferences>

  getUserById(userId: string): Promise<UserReadModel>
}
