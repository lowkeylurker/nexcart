import { Notification, NotificationType } from '@prisma/client'

export class NotificationAggregate {
  private isRead: boolean

  constructor(
    private readonly id: string | null,
    private readonly userId: string,
    private readonly type: NotificationType,
    private readonly title: string,
    private readonly message: string,
    private readonly data?: Record<string, unknown>,
    isRead = false
  ) {
    this.isRead = isRead
  }

  static hydrate(entity: Notification): NotificationAggregate {
    return new NotificationAggregate(
      entity.id,
      entity.userId,
      entity.type,
      entity.title,
      entity.message,
      (entity.data as Record<string, unknown> | null) ?? undefined,
      entity.isRead
    )
  }

  markAsRead(): void {
    this.isRead = true
  }

  getIsRead(): boolean {
    return this.isRead
  }
}
