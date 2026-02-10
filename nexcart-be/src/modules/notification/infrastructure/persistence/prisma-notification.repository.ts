import { Injectable } from '@nestjs/common'
import { Prisma, Notification } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

@Injectable()
export class PrismaNotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.NotificationCreateInput): Promise<Notification> {
    return this.prisma.notification.create({ data })
  }

  async findByUser(userId: string): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })
  }

  async findById(id: string): Promise<Notification | null> {
    return this.prisma.notification.findUnique({ where: { id } })
  }

  async update(
    id: string,
    data: Prisma.NotificationUpdateInput
  ): Promise<Notification> {
    return this.prisma.notification.update({ where: { id }, data })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.notification.delete({ where: { id } })
  }
}
