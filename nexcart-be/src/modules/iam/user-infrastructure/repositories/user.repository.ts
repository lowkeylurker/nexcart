import { Injectable } from '@nestjs/common'
import { Prisma, Role, User as PrismaUser } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import {
  AdminUserSummary,
  AuthUserContext,
  IUserRepository,
  ListUsersParams
} from '../ports/user-repository.port'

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
            phone: user.getPhone(),
            updatedAt: user.getUpdatedAt()
          }
        })
      : await this.prisma.user.upsert({
          where: { clerkId },
          update: {
            email: user.getEmail().getValue(),
            name: user.getName(),
            avatar: user.getAvatar(),
            phone: user.getPhone(),
            updatedAt: user.getUpdatedAt()
          },
          create: {
            clerkId,
            email: user.getEmail().getValue(),
            name: user.getName(),
            avatar: user.getAvatar(),
            phone: user.getPhone(),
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
        buyer: { select: { id: true } }
      }
    })

    if (!persisted) return null

    return {
      userId: persisted.id,
      role: persisted.role,
      buyerId: persisted.buyer?.id ?? null
    }
  }

  async ensureBuyerAccount(params: {
    clerkId: string
    email: string
    name: string
    avatar: string | null
    role: Role
  }): Promise<AuthUserContext> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.upsert({
          where: { clerkId: params.clerkId },
          update: {},
          create: {
            clerkId: params.clerkId,
            email: params.email,
            name: params.name,
            avatar: params.avatar,
            role: params.role
          },
          select: {
            id: true,
            role: true,
            buyer: { select: { id: true } }
          }
        })

        let buyerId = user.buyer?.id ?? null
        if (!buyerId && user.role === Role.BUYER) {
          const buyer = await tx.buyer.create({
            data: { userId: user.id },
            select: { id: true }
          })
          buyerId = buyer.id
        }

        return {
          userId: user.id,
          role: user.role,
          buyerId
        }
      })
    } catch (error) {
      const existing = await this.findAuthContextByClerkId(params.clerkId)
      if (existing) {
        return existing
      }
      throw error
    }
  }

  async findManyPaginated(
    params: ListUsersParams
  ): Promise<{ users: AdminUserSummary[]; total: number }> {
    const where: Prisma.UserWhereInput = { isDeleted: false }
    if (params.role) {
      where.role = params.role
    }
    if (params.search?.trim()) {
      const q = params.search.trim()
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } }
      ]
    }

    const skip = (params.page - 1) * params.limit
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          clerkId: true,
          email: true,
          name: true,
          phone: true,
          avatar: true,
          role: true,
          createdAt: true,
          buyer: {
            select: {
              _count: { select: { orders: true } }
            }
          }
        }
      }),
      this.prisma.user.count({ where })
    ])

    return {
      total,
      users: rows.map((row) => ({
        id: row.id,
        clerkId: row.clerkId,
        email: row.email,
        name: row.name,
        phone: row.phone,
        avatar: row.avatar,
        role: row.role,
        createdAt: row.createdAt,
        orderCount: row.buyer?._count.orders ?? 0
      }))
    }
  }

  async updateRole(
    userId: string,
    role: Role
  ): Promise<AdminUserSummary | null> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true }
    })
    if (!existing) return null

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        clerkId: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        createdAt: true,
        buyer: {
          select: {
            _count: { select: { orders: true } }
          }
        }
      }
    })

    return {
      id: updated.id,
      clerkId: updated.clerkId,
      email: updated.email,
      name: updated.name,
      phone: updated.phone,
      avatar: updated.avatar,
      role: updated.role,
      createdAt: updated.createdAt,
      orderCount: updated.buyer?._count.orders ?? 0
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
        notificationPreferences: {
          email: preferences.email,
          push: preferences.push,
          promotional: preferences.promotional
        }
      }
    })
  }

  private mapToDomain(raw: PrismaUser): User {
    return new User(
      raw.id,
      Email.create(raw.email),
      '',
      raw.name ?? '',
      raw.avatar,
      UserRole.create(raw.role),
      raw.createdAt,
      raw.updatedAt,
      raw.clerkId,
      raw.phone ?? null
    )
  }
}
