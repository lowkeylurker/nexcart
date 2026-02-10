import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { Inject } from '@nestjs/common'
import { Role } from '@prisma/client'
import { SyncUserCommand } from './sync-user.command'
import { IUserRepository } from '../../user-infrastructure/ports/user-repository.port'
import { User } from '../../user-domain/aggregates/user.aggregate'
import { Email } from '../../user-domain/value-objects/email.value-object'
import { UserRole } from '../../user-domain/value-objects/user-role.value-object'

@CommandHandler(SyncUserCommand)
export class SyncUserHandler implements ICommandHandler<SyncUserCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository
  ) {}

  async execute(command: SyncUserCommand): Promise<void> {
    const { clerkId, email, name, avatar, role } = command

    // Check if user already exists
    let user = await this.userRepository.findByClerkId(clerkId)

    if (user) {
      // Update existing user
      user.updateProfile(name || user.getName(), avatar || user.getAvatar())
      await this.userRepository.save(user)
    } else {
      // Create new user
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
}
