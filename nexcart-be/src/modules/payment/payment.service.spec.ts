import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException
} from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import {
  Payment,
  PaymentMethod,
  PaymentStatus
} from './domain/aggregates/payment.aggregate'
import { PaymentCompletedEvent } from './domain/events/payment-completed.event'
import { IPaymentRepository } from './domain/repositories/payment.repository.interface'
import { Money } from './domain/value-objects/money.vo'
import { PaymentGatewayFactory } from './infrastructure/gateways/payment-gateway.factory'
import { PaymentService } from './payment.service'

describe('PaymentService', () => {
  describe('initializePayment', () => {
    const baseOrder = {
      id: 10,
      finalPrice: 500000,
      buyer: {
        userId: 'user-uuid-1',
        user: { id: 'user-uuid-1', clerkId: 'clerk_1' }
      }
    }

    function makeService(
      orderRow: unknown = baseOrder,
      existingPayment: unknown = null
    ) {
      const saveMock = jest.fn((payment: unknown) => Promise.resolve(payment))
      const paymentRepository = {
        findByOrderId: jest.fn().mockResolvedValue(existingPayment),
        save: saveMock
      } as unknown as IPaymentRepository

      const gatewayFactory = {
        getGateway: jest.fn().mockReturnValue({
          createPaymentIntent: jest.fn().mockResolvedValue({
            paymentUrl: 'https://pay.test/checkout',
            clientSecret: 'sec_123'
          })
        })
      } as unknown as PaymentGatewayFactory

      const prisma = {
        order: {
          findUnique: jest.fn().mockResolvedValue(orderRow)
        }
      } as unknown as PrismaService

      const eventBus = { publish: jest.fn() } as unknown as EventBus

      return {
        service: new PaymentService(
          paymentRepository,
          gatewayFactory,
          prisma,
          eventBus
        ),
        saveMock
      }
    }

    it('rejects unknown order with 404 NotFoundException', async () => {
      const { service } = makeService(null)

      await expect(
        service.initializePayment({
          orderId: '10',
          userId: 'clerk_1',
          amount: 500000,
          currency: 'VND',
          method: 'STRIPE',
          idempotencyKey: 'idem-1'
        })
      ).rejects.toThrow(NotFoundException)
    })

    it('rejects non-owner caller with 403 ForbiddenException', async () => {
      const { service } = makeService(baseOrder)

      await expect(
        service.initializePayment({
          orderId: '10',
          userId: 'other_clerk',
          amount: 500000,
          currency: 'VND',
          method: 'STRIPE',
          idempotencyKey: 'idem-2'
        })
      ).rejects.toThrow(ForbiddenException)
    })

    it('rejects amount mismatch with 400 BadRequestException', async () => {
      const { service } = makeService(baseOrder)

      await expect(
        service.initializePayment({
          orderId: '10',
          userId: 'clerk_1',
          amount: 1000,
          currency: 'VND',
          method: 'STRIPE',
          idempotencyKey: 'idem-3'
        })
      ).rejects.toThrow(BadRequestException)
    })

    it('rejects duplicate active payment with 409 ConflictException', async () => {
      const { service } = makeService(baseOrder, {
        isPending: () => true,
        isCompleted: () => false
      })

      await expect(
        service.initializePayment({
          orderId: '10',
          userId: 'clerk_1',
          amount: 500000,
          currency: 'VND',
          method: 'COD',
          idempotencyKey: 'idem-4'
        })
      ).rejects.toThrow(ConflictException)
    })

    it('creates COD payment without invoking gateway intent', async () => {
      const { service, saveMock } = makeService(baseOrder, null)

      const result = await service.initializePayment({
        orderId: '10',
        userId: 'clerk_1',
        amount: 500000,
        currency: 'VND',
        method: 'COD',
        idempotencyKey: 'idem-5'
      })

      expect(result.paymentId).toBeDefined()
      expect(saveMock).toHaveBeenCalledTimes(1)
    })
  })

  describe('handleWebhook', () => {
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
        service: new PaymentService(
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
      const { service } = setup(null, false)

      await expect(service.handleWebhook('STRIPE', {}, {})).rejects.toThrow(
        BadRequestException
      )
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
      const { service, saveMock, publishAllMock } = setup(payment)

      await service.handleWebhook(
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
      const { service, saveMock, publishAllMock } = setup(payment)

      await service.handleWebhook(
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

      expect(saveMock).not.toHaveBeenCalled()
      expect(publishAllMock).not.toHaveBeenCalled()
    })
  })
})
