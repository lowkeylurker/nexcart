import { EventsHandler, IEventHandler } from '@nestjs/cqrs'
import { NotificationType } from '@prisma/client'

import { NotificationQueueService } from '../../infrastructure/queue/notification-queue.service'
import { CreateNotificationDto } from '../../dtos/requests/create-notification.dto'
import { PaymentCompletedEvent } from '~/modules/payment/domain/events/payment-completed.event'

@EventsHandler(PaymentCompletedEvent)
export class PaymentCompletedEventHandler
  implements IEventHandler<PaymentCompletedEvent>
{
  constructor(private readonly notificationQueue: NotificationQueueService) {}

  async handle(event: PaymentCompletedEvent) {
    const payload: CreateNotificationDto = {
      userId: event.userId,
      type: NotificationType.ORDER_UPDATE,
      title: 'Payment completed',
      message: `Payment for order ${event.orderId} completed (${event.amount} ${event.currency}).`,
      data: { orderId: event.orderId, paymentId: event.paymentId }
    }

    await this.notificationQueue.add('payment-completed', payload)
  }
}
