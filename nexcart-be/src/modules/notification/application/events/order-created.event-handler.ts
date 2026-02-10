import { EventsHandler, IEventHandler } from '@nestjs/cqrs'
import { NotificationType } from '@prisma/client'

import { NotificationQueueService } from '../../infrastructure/queue/notification-queue.service'
import { CreateNotificationDto } from '../../dtos/requests/create-notification.dto'
import { OrderPlacedEvent } from '~/modules/sales/application/events/order-placed.event'

@EventsHandler(OrderPlacedEvent)
export class OrderCreatedEventHandler
  implements IEventHandler<OrderPlacedEvent>
{
  constructor(private readonly notificationQueue: NotificationQueueService) {}

  async handle(event: OrderPlacedEvent) {
    const payload: CreateNotificationDto = {
      userId: event.userId,
      type: NotificationType.ORDER_UPDATE,
      title: 'Order placed',
      message: `Your order ${event.orderNumber} has been placed successfully`,
      data: { orderId: event.orderId }
    }

    await this.notificationQueue.add('order-created', payload)
  }
}
