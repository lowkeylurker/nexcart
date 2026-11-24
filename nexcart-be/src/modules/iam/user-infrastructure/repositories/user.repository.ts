import { Injectable } from '@nestjs/common'
import { User as PrismaUser } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { AuthUserContext, IUserRepository } from '../ports/user-repository.port'

import { NotificationPreferences } from '~/modules/iam/user-application/dtos/commands/update-user-settings.command'
import { User } from '~/modules/iam/user-domain/aggregates/user.aggregate'
import { Email } from '~/modules/iam/user-domain/value-objects/email.value-object'
import { UserRole } from '~/modules/iam/user-domain/value-objects/user-role.value-object'

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private prisma: PrismaService) {}

  async save(user: User): Promise<User> {
    const existingId = user.getId()
    const clerkId = user.getClerkId()

    const persisted = existingId
      ? await this.prisma.user.update({
          where: { id: existingId },
          data: {
            name: user.getName(),
            avatar: user.getAvatar(),
            updatedAt: user.getUpdatedAt()
          }
        })
      : await this.prisma.user.upsert({
          where: { clerkId },
          update: {
            email: user.getEmail().getValue(),
            name: user.getName(),
            avatar: user.getAvatar(),
            updatedAt: user.getUpdatedAt()
          },
          create: {
            clerkId,
            email: user.getEmail().getValue(),
            name: user.getName(),
            avatar: user.getAvatar(),
            role: user.getRole().getValue()
          }
        })

    return this.mapToDomain(persisted)
  }

  async findById(id: string): Promise<User | null> {
    const persisted = await this.prisma.user.findUnique({
      where: { id }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findByEmail(email: string): Promise<User | null> {
    const persisted = await this.prisma.user.findUnique({
      where: { email }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  // Legacy method alias for auth service compatibility
  async findOneByEmail(email: string): Promise<PrismaUser | null> {
    return this.prisma.user.findUnique({
      where: { email }
    })
  }

  // Legacy method for ws-auth guard compatibility
  async findIdByUserId(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true }
    })
    return user?.id ?? null
  }

  async findByClerkId(clerkId: string): Promise<User | null> {
    const persisted = await this.prisma.user.findUnique({
      where: { clerkId }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findAuthContextByClerkId(
    clerkId: string
  ): Promise<AuthUserContext | null> {
    const persisted = await this.prisma.user.findUnique({
      where: { clerkId },
      select: {
        id: true,
        role: true,
        buyer: { select: { id: true } },
        seller: { select: { id: true } }
      }
    })

    if (!persisted) return null

    return {
      userId: persisted.id,
      role: persisted.role,
      buyerId: persisted.buyer?.id ?? null,
      sellerId: persisted.seller?.id ?? null
    }
  }

  async getNotificationPreferences(
    userId: string
  ): Promise<NotificationPreferences> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { notificationPreferences: true }
    })

    const defaultPrefs: NotificationPreferences = {
      email: true,
      push: true,
      promotional: false
    }

    if (!user?.notificationPreferences) {
      return defaultPrefs
    }

    return user.notificationPreferences as unknown as NotificationPreferences
  }

  async updateNotificationPreferences(
    userId: string,
    preferences: NotificationPreferences
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        notificationPreferences: preferences as unknown as object
      }
    })
  }

  private mapToDomain(raw: PrismaUser): User {
    return new User(
      raw.id,
      Email.create(raw.email),
      '', // password not stored in schema
      raw.name ?? '',
      raw.avatar,
      UserRole.create(raw.role),
      raw.createdAt,
      raw.updatedAt,
      raw.clerkId
    )
  }
}
