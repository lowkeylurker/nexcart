import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaModule } from 'prisma/prisma.module'

import { IamModule } from '../iam/iam.module'
import { OrderCreatedEventHandler } from './application/events/order-created.event-handler'
import { PaymentCompletedEventHandler } from './application/events/payment-completed.event-handler'
import { GetUserNotificationsHandler } from './application/queries/get-user-notifications.handler'
import { EMAIL_SERVICE_TOKEN } from './domain/interfaces/email-service.interface'
import { PUSH_SERVICE_TOKEN } from './domain/interfaces/push-service.interface'
import { NullEmailService } from './infrastructure/email/null-email.service'
import { NotificationGateway } from './infrastructure/gateways/notification.gateway'
import { PrismaNotificationRepository } from './infrastructure/persistence/prisma-notification.repository'
import { SocketPushService } from './infrastructure/push/socket-push.service'
import { NotificationQueueService } from './infrastructure/queue/notification-queue.service'
import { NotificationProcessor } from './infrastructure/queue/notification.processor'
import { NotificationController } from './notification.controller'
import { NotificationService } from './notification.service'

import { CommonModule } from '~/common/common.module'

const QueryHandlers = [GetUserNotificationsHandler]
const EventHandlers = [OrderCreatedEventHandler, PaymentCompletedEventHandler]

@Module({
  imports: [CommonModule, ConfigModule, CqrsModule, PrismaModule, IamModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationGateway,
    NotificationQueueService,
    NotificationProcessor,
    PrismaNotificationRepository,
    SocketPushService,
    NullEmailService,
    ...QueryHandlers,
    ...EventHandlers,
    {
      provide: EMAIL_SERVICE_TOKEN,
      useExisting: NullEmailService
    },
    {
      provide: PUSH_SERVICE_TOKEN,
      useExisting: SocketPushService
    }
  ],
  exports: [NotificationService, NotificationQueueService]
})
export class NotificationModule {}
