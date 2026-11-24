import { BadRequestException } from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { HandleWebhookCommand } from './handle-webhook.command'
import { HandleWebhookHandler } from './handle-webhook.handler'
import {
  Payment,
  PaymentMethod,
  PaymentStatus
} from '../../domain/aggregates/payment.aggregate'
import { PaymentCompletedEvent } from '../../domain/events/payment-completed.event'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'
import { Money } from '../../domain/value-objects/money.vo'
import { PaymentGatewayFactory } from '../../infrastructure/gateways/payment-gateway.factory'

describe('HandleWebhookHandler', () => {
  function setup(payment: Payment | null, isValidSignature = true) {
    const saveMock = jest.fn((p: Payment) => Promise.resolve(p))
    const paymentRepository = {
      findByOrderId: jest.fn().mockResolvedValue(payment),
      findByGatewayTransactionId: jest.fn().mockResolvedValue(payment),
      save: saveMock
    } as unknown as IPaymentRepository

    const gatewayFactory = {
      getGateway: jest.fn().mockReturnValue({
        verifyWebhookSignature: jest.fn().mockReturnValue(isValidSignature)
      })
    } as unknown as PaymentGatewayFactory

    const prisma = {
      paymentTransaction: {
        create: jest.fn().mockResolvedValue({ id: 1 })
      }
    } as unknown as PrismaService

    const publishAllMock = jest.fn().mockResolvedValue(undefined)
    const eventBus = {
      publishAll: publishAllMock
    } as unknown as EventBus

    return {
      handler: new HandleWebhookHandler(
        paymentRepository,
        gatewayFactory,
        prisma,
        eventBus
      ),
      saveMock,
      publishAllMock
    }
  }

  it('rejects invalid webhook signature with BadRequestException', async () => {
    const { handler } = setup(null, false)

    await expect(
      handler.execute(new HandleWebhookCommand('STRIPE', {}, {}))
    ).rejects.toThrow(BadRequestException)
  })

  it('completes pending payment and publishes PaymentCompletedEvent with userId', async () => {
    const payment = new Payment(
      '42',
      '10',
      'user-uuid-1',
      Money.create(500000, 'VND'),
      PaymentStatus.PENDING,
      PaymentMethod.STRIPE,
      new Date(),
      new Date()
    )
    const { handler, saveMock, publishAllMock } = setup(payment)

    await handler.execute(
      new HandleWebhookCommand(
        'STRIPE',
        {
          type: 'payment_intent.succeeded',
          data: {
            object: {
              id: 'pi_123',
              status: 'succeeded',
              metadata: { orderId: '10' }
            }
          }
        },
        { 'stripe-signature': 'sig' }
      )
    )

    expect(payment.getStatus()).toBe(PaymentStatus.COMPLETED)
    expect(saveMock).toHaveBeenCalledTimes(1)
    expect(publishAllMock).toHaveBeenCalledWith([
      expect.objectContaining({
        paymentId: '42',
        orderId: '10',
        userId: 'user-uuid-1'
      })
    ])
    const published = publishAllMock.mock.calls[0] as [unknown[]]
    expect(published[0][0]).toBeInstanceOf(PaymentCompletedEvent)
    expect(payment.getDomainEvents()).toHaveLength(0)
  })

  it('ignores duplicate completed webhook without republishing event', async () => {
    const payment = new Payment(
      '42',
      '10',
      'user-uuid-1',
      Money.create(500000, 'VND'),
      PaymentStatus.COMPLETED,
      PaymentMethod.STRIPE,
      new Date(),
      new Date()
    )
    const { handler, saveMock, publishAllMock } = setup(payment)

    await handler.execute(
      new HandleWebhookCommand(
        'STRIPE',
        {
          type: 'payment_intent.succeeded',
          data: {
            object: {
              id: 'pi_123',
              status: 'succeeded',
              metadata: { orderId: '10' }
            }
          }
        },
        {}
      )
    )

    expect(saveMock).not.toHaveBeenCalled()
    expect(publishAllMock).not.toHaveBeenCalled()
  })
})
