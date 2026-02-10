import { Injectable, NotFoundException } from '@nestjs/common'

import { CreateNotificationDto } from './dtos/requests/create-notification.dto'
import { NotificationAggregate } from './domain/notification.aggregate'
import { PrismaNotificationRepository } from './infrastructure/persistence/prisma-notification.repository'
import { NotificationQueueService } from './infrastructure/queue/notification-queue.service'

@Injectable()
export class NotificationService {
  constructor(
    private readonly notificationRepository: PrismaNotificationRepository,
    private readonly notificationQueue: NotificationQueueService
  ) {}

  async findAll(userId: string) {
    return this.notificationRepository.findByUser(userId)
  }

  async enqueueNotification(
    data: CreateNotificationDto
  ): Promise<{ id?: string }> {
    return this.notificationQueue.add('manual-dispatch', data)
  }

  async markAsRead(notificationId: string, userId: string) {
    const existing = await this.notificationRepository.findById(notificationId)

    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Notification not found')
    }

    const aggregate = NotificationAggregate.hydrate(existing)
    aggregate.markAsRead()

    return this.notificationRepository.update(notificationId, {
      isRead: aggregate.getIsRead()
    })
  }

  async delete(notificationId: string, userId: string) {
    const existing = await this.notificationRepository.findById(notificationId)

    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Notification not found')
    }

    await this.notificationRepository.delete(notificationId)
  }
}
