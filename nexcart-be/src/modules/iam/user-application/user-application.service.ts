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
import { SellerProfileReadModel } from './dtos/read-models/seller-profile.read-model'
import { UserReadModel } from './dtos/read-models/user.read-model'
import { IUserApplicationService } from './ports/user-application.service.port'

import { UserNotFoundException } from '~/modules/iam/user-domain/exceptions/user-not-found.exception'
import { UserDomainService } from '~/modules/iam/user-domain/services/user-domain.service'
import { IBuyerAddressRepository } from '~/modules/iam/user-infrastructure/ports/buyer-address-repository.port'
import { IBuyerRepository } from '~/modules/iam/user-infrastructure/ports/buyer-repository.port'
import { ISellerRepository } from '~/modules/iam/user-infrastructure/ports/seller-repository.port'
import { IUserRepository } from '~/modules/iam/user-infrastructure/ports/user-repository.port'

@Injectable()
export class UserApplicationService implements IUserApplicationService {
  constructor(
    private userDomainService: UserDomainService,
    @Inject('IUserRepository')
    private userRepository: IUserRepository,
    @Inject('IBuyerRepository')
    private buyerRepository: IBuyerRepository,
    @Inject('ISellerRepository')
    private sellerRepository: ISellerRepository,
    @Inject('IBuyerAddressRepository')
    private addressRepository: IBuyerAddressRepository,
    private eventEmitter: EventEmitter2,
    private userEntityToReadModelMapper: UserEntityToReadModelMapper
  ) {}

  async getUserProfile(
    command: GetUserProfileCommand
  ): Promise<BuyerProfileReadModel | SellerProfileReadModel> {
    // ✅ Validate role via domain service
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

    if (command.role === Role.BUYER) {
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
          avatar: user.getAvatar()
        },
        buyer?.getPhone() || null,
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

    if (command.role === Role.SELLER) {
      const seller = await this.sellerRepository.findByUserId(command.userId)
      if (!seller) {
        throw new NotFoundException('Seller profile not found')
      }

      return new SellerProfileReadModel(seller.getId(), seller.getSellerId(), {
        id: user.getId(),
        name: user.getName(),
        email: user.getEmail().getValue(),
        avatar: user.getAvatar()
      })
    }

    throw new BadRequestException('Invalid user role')
  }

  async updateUserProfile(
    command: UpdateUserProfileCommand
  ): Promise<UserReadModel> {
    const user = await this.userRepository.findById(command.userId)
    if (!user) {
      throw new UserNotFoundException(command.userId)
    }

    // ✅ Validate profile update via domain service (pure logic)
    if (command.name || command.avatar) {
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

    // ✅ Update user aggregate
    if (command.name) {
      user.updateProfile(command.name, command.avatar || user.getAvatar())
    }

    // ✅ Persist updated aggregate
    const updatedUser = await this.userRepository.save(user)

    // ✅ Emit domain event
    this.eventEmitter.emit('user.profile-updated', {
      userId: updatedUser.getId(),
      name: updatedUser.getName()
    })

    // ✅ Update buyer-specific data (address)
    if (command.role === Role.BUYER && command.defaultBuyerAddressId) {
      const buyer = await this.buyerRepository.findByUserId(command.userId)
      const buyerId = buyer?.getId()
      if (buyer && buyerId) {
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

    // ✅ Validate avatar via domain service
    this.userDomainService.validateProfileUpdate(
      user.getName(),
      command.avatarUrl
    )

    // ✅ Update aggregate
    user.updateProfile(user.getName(), command.avatarUrl)

    // ✅ Persist
    const updatedUser = await this.userRepository.save(user)

    // ✅ Emit event
    this.eventEmitter.emit('user.avatar-uploaded', {
      userId: updatedUser.getId(),
      avatarUrl: command.avatarUrl
    })

    return this.userEntityToReadModelMapper.map(updatedUser)
  }

  async getPublicSellerProfile(
    sellerId: string
  ): Promise<SellerProfileReadModel> {
    const seller = await this.sellerRepository.findBySellerId(sellerId)
    if (!seller) {
      throw new NotFoundException('Seller not found')
    }

    const user = await this.userRepository.findById(seller.getUserId())
    if (!user) {
      throw new UserNotFoundException(seller.getUserId())
    }

    return new SellerProfileReadModel(seller.getId(), seller.getSellerId(), {
      id: user.getId(),
      name: user.getName(),
      email: user.getEmail().getValue(),
      avatar: user.getAvatar()
    })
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

    // Get current preferences from repository and merge with updates
    const currentPrefs = await this.userRepository.getNotificationPreferences(
      command.userId
    )

    const updatedPrefs: NotificationPreferences = {
      ...currentPrefs,
      ...command.notificationPreferences
    }

    // Update user settings via repository
    await this.userRepository.updateNotificationPreferences(
      command.userId,
      updatedPrefs
    )

    // Emit event
    this.eventEmitter.emit('user.settings-updated', {
      userId: command.userId,
      notificationPreferences: updatedPrefs
    })

    return updatedPrefs
  }
}
