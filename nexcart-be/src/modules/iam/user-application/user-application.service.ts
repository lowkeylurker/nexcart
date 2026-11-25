import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { Role } from '@prisma/client'

import { GetUserProfileCommand } from './dtos/commands/get-user-profile.command'
import { UpdateUserProfileCommand } from './dtos/commands/update-user-profile.command'
import {
  NotificationPreferences,
  UpdateUserSettingsCommand
} from './dtos/commands/update-user-settings.command'
import { UploadUserAvatarCommand } from './dtos/commands/upload-user-avatar.command'
import { UserEntityToReadModelMapper } from './dtos/mappers/user-entity-to-read-model.mapper'
import { BuyerProfileReadModel } from './dtos/read-models/buyer-profile.read-model'
import { UserReadModel } from './dtos/read-models/user.read-model'
import { IUserApplicationService } from './ports/user-application.service.port'

import { UserNotFoundException } from '~/modules/iam/user-domain/exceptions/user-not-found.exception'
import { UserDomainService } from '~/modules/iam/user-domain/services/user-domain.service'
import { IBuyerAddressRepository } from '~/modules/iam/user-infrastructure/ports/buyer-address-repository.port'
import { IBuyerRepository } from '~/modules/iam/user-infrastructure/ports/buyer-repository.port'
import {
  AdminUserSummary,
  IUserRepository,
  ListUsersParams
} from '~/modules/iam/user-infrastructure/ports/user-repository.port'

@Injectable()
export class UserApplicationService implements IUserApplicationService {
  constructor(
    private userDomainService: UserDomainService,
    @Inject('IUserRepository')
    private userRepository: IUserRepository,
    @Inject('IBuyerRepository')
    private buyerRepository: IBuyerRepository,
    @Inject('IBuyerAddressRepository')
    private addressRepository: IBuyerAddressRepository,
    private eventEmitter: EventEmitter2,
    private userEntityToReadModelMapper: UserEntityToReadModelMapper
  ) {}

  async getUserProfile(
    command: GetUserProfileCommand
  ): Promise<BuyerProfileReadModel> {
    const isValidRole = this.userDomainService.validateUserRole(
      command.role as Role,
      command.role as Role
    )
    if (!isValidRole) {
      throw new BadRequestException('Invalid user role')
    }

    const user = await this.userRepository.findById(command.userId)
    if (!user) {
      throw new UserNotFoundException(command.userId)
    }

    const buyer = await this.buyerRepository.findByUserId(command.userId)
    const buyerId = buyer?.getId()
    const defaultAddress =
      buyer && buyerId
        ? await this.addressRepository.findDefaultByBuyerId(buyerId)
        : null

    const addressId = defaultAddress?.getId()

    return new BuyerProfileReadModel(
      {
        id: user.getId() ?? '',
        email: user.getEmail().getValue(),
        name: user.getName(),
        avatar: user.getAvatar(),
        role: user.getRole().getValue()
      },
      user.getPhone(),
      defaultAddress && addressId != null
        ? {
            id: addressId,
            street: defaultAddress.getAddress().street,
            city: defaultAddress.getAddress().city,
            postalCode: defaultAddress.getAddress().postalCode,
            isDefault: defaultAddress.isDefaultAddress()
          }
        : null
    )
  }

  async updateUserProfile(
    command: UpdateUserProfileCommand
  ): Promise<UserReadModel> {
    const user = await this.userRepository.findById(command.userId)
    if (!user) {
      throw new UserNotFoundException(command.userId)
    }

    if (command.name !== undefined || command.avatar !== undefined) {
      try {
        this.userDomainService.validateProfileUpdate(
          command.name,
          command.avatar
        )
      } catch (error) {
        throw new BadRequestException(
          error instanceof Error ? error.message : 'Invalid profile update'
        )
      }
    }

    const nextName =
      command.name !== undefined ? command.name.trim() : user.getName()
    const nextAvatar =
      command.avatar !== undefined ? command.avatar : user.getAvatar()
    const nextPhone =
      command.phone !== undefined ? command.phone.trim() || null : undefined

    user.updateProfile(nextName, nextAvatar, nextPhone)

    const updatedUser = await this.userRepository.save(user)

    this.eventEmitter.emit('user.profile-updated', {
      userId: updatedUser.getId(),
      name: updatedUser.getName()
    })

    if (
      command.role === Role.BUYER &&
      command.defaultBuyerAddressId &&
      command.defaultBuyerAddressId > 0
    ) {
      const buyer = await this.buyerRepository.findByUserId(command.userId)
      const buyerId = buyer?.getId()
      if (buyer && buyerId) {
        const targetAddress = await this.addressRepository.findById(
          command.defaultBuyerAddressId
        )
        if (!targetAddress || targetAddress.getBuyerId() !== buyerId) {
          throw new NotFoundException('Buyer address not found')
        }
        const oldDefaultAddress =
          await this.addressRepository.findDefaultByBuyerId(buyerId)
        const oldAddressId = oldDefaultAddress?.getId()
        if (
          oldDefaultAddress &&
          oldAddressId != null &&
          oldAddressId !== command.defaultBuyerAddressId
        ) {
          await this.addressRepository.updateIsDefault(oldAddressId, false)
        }
        await this.addressRepository.updateIsDefault(
          command.defaultBuyerAddressId,
          true
        )
      }
    }

    return this.userEntityToReadModelMapper.map(updatedUser)
  }

  async uploadUserAvatar(
    command: UploadUserAvatarCommand
  ): Promise<UserReadModel> {
    const user = await this.userRepository.findById(command.userId)
    if (!user) {
      throw new UserNotFoundException(command.userId)
    }

    this.userDomainService.validateProfileUpdate(
      user.getName(),
      command.avatarUrl
    )

    user.updateProfile(user.getName(), command.avatarUrl)

    const updatedUser = await this.userRepository.save(user)

    this.eventEmitter.emit('user.avatar-uploaded', {
      userId: updatedUser.getId(),
      avatarUrl: command.avatarUrl
    })

    return this.userEntityToReadModelMapper.map(updatedUser)
  }

  async listUsers(
    params: ListUsersParams
  ): Promise<{ users: AdminUserSummary[]; total: number }> {
    return this.userRepository.findManyPaginated(params)
  }

  async updateUserRole(userId: string, role: Role): Promise<AdminUserSummary> {
    const updated = await this.userRepository.updateRole(userId, role)
    if (!updated) {
      throw new NotFoundException('User not found')
    }
    return updated
  }

  async getUserById(userId: string): Promise<UserReadModel> {
    const user = await this.userRepository.findById(userId)
    if (!user) {
      throw new UserNotFoundException(userId)
    }

    return this.userEntityToReadModelMapper.map(user)
  }

  async updateUserSettings(
    command: UpdateUserSettingsCommand
  ): Promise<NotificationPreferences> {
    const user = await this.userRepository.findById(command.userId)
    if (!user) {
      throw new UserNotFoundException(command.userId)
    }

    const currentPrefs = await this.userRepository.getNotificationPreferences(
      command.userId
    )

    const updatedPrefs: NotificationPreferences = {
      ...currentPrefs,
      ...command.notificationPreferences
    }

    await this.userRepository.updateNotificationPreferences(
      command.userId,
      updatedPrefs
    )

    this.eventEmitter.emit('user.settings-updated', {
      userId: command.userId,
      notificationPreferences: updatedPrefs
    })

    return updatedPrefs
  }
}
