import { PaymentEventsOrderHandler } from './payment-events-order.handler'
import {
  Order,
  OrderStatus,
  PaymentStatus
} from '../../domain/aggregates/order.aggregate'
import { IInventoryServiceAdapter } from '../../domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from '../../domain/ports/i-order.repository'
import { Money } from '../../domain/value-objects/money.vo'

import { PaymentCompletedEvent } from '~/modules/payment/domain/events/payment-completed.event'
import { PaymentFailedEvent } from '~/modules/payment/domain/events/payment-failed.event'
import { PaymentRefundedEvent } from '~/modules/payment/domain/events/payment-refunded.event'

function createOrder(
  status = OrderStatus.PENDING_PAYMENT,
  paymentStatus = PaymentStatus.UNPAID
): Order {
  const order = new Order(
    '10',
    'ORD-10',
    'user-1',
    new Money(1000, 'VND'),
    status,
    paymentStatus,
    new Date(),
    new Date()
  )
  order.addItem('1', 'SKU-1', 'Item 1', new Money(1000, 'VND'), 2, 1)
  return order
}

describe('PaymentEventsOrderHandler', () => {
  function setup(order: Order | null) {
    const saveMock = jest.fn().mockResolvedValue(undefined)
    const orderRepository = {
      findById: jest.fn().mockResolvedValue(order),
      save: saveMock
    } as unknown as IOrderRepository

    const confirmSaleMock = jest.fn().mockResolvedValue(undefined)
    const releaseStockMock = jest.fn().mockResolvedValue(undefined)
    const inventoryAdapter = {
      confirmSale: confirmSaleMock,
      releaseStock: releaseStockMock
    } as unknown as IInventoryServiceAdapter

    return {
      handler: new PaymentEventsOrderHandler(orderRepository, inventoryAdapter),
      saveMock,
      confirmSaleMock,
      releaseStockMock
    }
  }

  it('marks order paid and confirms sale on PaymentCompletedEvent', async () => {
    const order = createOrder()
    const { handler, saveMock, confirmSaleMock } = setup(order)

    await handler.handle(
      new PaymentCompletedEvent(
        'pay-1',
        '10',
        'user-1',
        2000,
        'VND',
        new Date()
      )
    )

    expect(order.getStatus()).toBe(OrderStatus.PAID)
    expect(order.getPaymentStatus()).toBe(PaymentStatus.PAID)
    expect(saveMock).toHaveBeenCalledWith(order)
    expect(confirmSaleMock).toHaveBeenCalledWith([
      {
        sku: 'SKU-1',
        amount: 2,
        reason: 'Payment event for order ORD-10'
      }
    ])
  })

  it('cancels pending order and releases stock on PaymentFailedEvent', async () => {
    const order = createOrder()
    const { handler, saveMock, releaseStockMock } = setup(order)

    await handler.handle(
      new PaymentFailedEvent('pay-1', '10', 'Card declined', new Date())
    )

    expect(order.getStatus()).toBe(OrderStatus.CANCELLED)
    expect(saveMock).toHaveBeenCalledWith(order)
    expect(releaseStockMock).toHaveBeenCalledTimes(1)
  })

  it('marks paid order refunded on PaymentRefundedEvent', async () => {
    const order = createOrder(OrderStatus.PAID, PaymentStatus.PAID)
    const { handler, saveMock } = setup(order)

    await handler.handle(
      new PaymentRefundedEvent('pay-1', '10', 2000, new Date())
    )

    expect(order.getPaymentStatus()).toBe(PaymentStatus.REFUNDED)
    expect(saveMock).toHaveBeenCalledWith(order)
  })
})
