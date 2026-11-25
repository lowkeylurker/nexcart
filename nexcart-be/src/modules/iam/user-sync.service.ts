import { Inject, Injectable } from '@nestjs/common'
import { Role } from '@prisma/client'

import { User } from './user-domain/aggregates/user.aggregate'
import { Email } from './user-domain/value-objects/email.value-object'
import { UserRole } from './user-domain/value-objects/user-role.value-object'
import { IUserRepository } from './user-infrastructure/ports/user-repository.port'

export interface SyncUserInput {
  clerkId: string
  email: string
  name?: string
  avatar?: string
  role?: string
}

/**
 * Synchronizes Clerk webhook user records into the local User repository.
 */
@Injectable()
export class UserSyncService {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository
  ) {}

  async syncUser(input: SyncUserInput): Promise<void> {
    const { clerkId, email, name, avatar, role } = input

    let user = await this.userRepository.findByClerkId(clerkId)

    if (user) {
      user.updateProfile(name || user.getName(), avatar || user.getAvatar())
      await this.userRepository.save(user)
      return
    }

    const emailVO = Email.create(email)
    const roleEnum =
      role && Object.values(Role).includes(role as Role)
        ? (role as Role)
        : Role.BUYER
    const roleVO = UserRole.create(roleEnum)

    user = User.createFromClerk(clerkId, emailVO, name || '', avatar, roleVO)
    await this.userRepository.save(user)
  }
}
