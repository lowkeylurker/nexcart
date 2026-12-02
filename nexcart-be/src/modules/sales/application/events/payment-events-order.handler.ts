import { Inject, Injectable, Logger } from '@nestjs/common'
import { EventsHandler, IEventHandler } from '@nestjs/cqrs'

import {
  OrderStatus,
  PaymentStatus
} from '../../domain/aggregates/order.aggregate'
import { IInventoryServiceAdapter } from '../../domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from '../../domain/ports/i-order.repository'

import { PaymentCompletedEvent } from '~/modules/payment/domain/events/payment-completed.event'
import { PaymentFailedEvent } from '~/modules/payment/domain/events/payment-failed.event'
import { PaymentRefundedEvent } from '~/modules/payment/domain/events/payment-refunded.event'

type PaymentEvent =
  | PaymentCompletedEvent
  | PaymentFailedEvent
  | PaymentRefundedEvent

@Injectable()
@EventsHandler(PaymentCompletedEvent, PaymentFailedEvent, PaymentRefundedEvent)
export class PaymentEventsOrderHandler implements IEventHandler<PaymentEvent> {
  private readonly logger = new Logger(PaymentEventsOrderHandler.name)

  constructor(
    @Inject('IOrderRepository')
    private readonly orderRepository: IOrderRepository,
    @Inject('IInventoryServiceAdapter')
    private readonly inventoryAdapter: IInventoryServiceAdapter
  ) {}

  async handle(event: PaymentEvent): Promise<void> {
    // The provider saves Payment before dispatching. Use the previous
    // fulfillment state to decide whether Sales has applied this event.
    const order = await this.orderRepository.findById(event.orderId, {
      forPaymentEvent: true
    })
    if (!order) {
      this.logger.warn(
        `Order ${event.orderId} not found while handling ${event.constructor.name}`
      )
      return
    }

    if (order.getOrderMetadata()?.codInitExpiresAt) return

    const stockItems = order.getItems().map((item) => ({
      sku: item.getSku(),
      amount: item.getQuantity(),
      reason: `Payment event for order ${order.getOrderNumber()}`
    }))

    if (event instanceof PaymentCompletedEvent) {
      if (
        order.getPaymentStatus() !== PaymentStatus.PAID &&
        order.getStatus() !== OrderStatus.CANCELLED
      ) {
        order.markAsPaid()
        await this.orderRepository.save(order)
        if (stockItems.length > 0) {
          await this.inventoryAdapter.confirmSale(stockItems)
        }
      }
      return
    }

    if (event instanceof PaymentFailedEvent) {
      if (order.getStatus() === OrderStatus.PENDING_PAYMENT) {
        order.cancel()
        await this.orderRepository.save(order)
        if (stockItems.length > 0) {
          await this.inventoryAdapter.releaseStock(stockItems)
        }
      }
      return
    }

    if (event instanceof PaymentRefundedEvent) {
      if (order.getPaymentStatus() === PaymentStatus.PAID) {
        order.refund()
        await this.orderRepository.save(order)
      }
    }
  }
}
