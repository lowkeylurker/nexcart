import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'

import { PrismaNotificationRepository } from '../../infrastructure/persistence/prisma-notification.repository'
import { GetUserNotificationsQuery } from './get-user-notifications.query'

@QueryHandler(GetUserNotificationsQuery)
export class GetUserNotificationsHandler
  implements IQueryHandler<GetUserNotificationsQuery>
{
  constructor(
    private readonly notificationRepository: PrismaNotificationRepository
  ) {}

  async execute(query: GetUserNotificationsQuery) {
    return this.notificationRepository.findByUser(query.userId)
  }
}
