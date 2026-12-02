import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException
} from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { type Prisma } from '@prisma/client'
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
      orderCode: 'ORD-10',
      status: 'PENDING',
      finalPrice: 500000,
      buyer: {
        userId: 'user-uuid-1',
        user: { id: 'user-uuid-1', clerkId: 'clerk_1', role: 'BUYER' }
      }
    }

    function makeService(
      orderRow: unknown = baseOrder,
      existingPayment: unknown = null
    ) {
      const saveMock = jest.fn().mockResolvedValue({ getId: () => '52' })
      const paymentRepository = {
        findByOrderId: jest.fn().mockResolvedValue(existingPayment),
        save: saveMock
      } as unknown as IPaymentRepository

      const gatewayMock = jest.fn().mockReturnValue({
        createPaymentIntent: jest.fn().mockResolvedValue({
          paymentUrl: 'https://pay.test/checkout',
          clientSecret: 'sec_123'
        })
      })
      const gatewayFactory = {
        getGateway: gatewayMock
      } as unknown as PaymentGatewayFactory
      const createAuditMock = jest.fn().mockResolvedValue(undefined)
      const prisma = {
        $transaction: jest.fn(
          (operation: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
            operation(prisma as unknown as Prisma.TransactionClient)
        ),
        order: {
          findUnique: jest.fn().mockResolvedValue(orderRow),
          update: jest.fn().mockResolvedValue(undefined)
        },
        paymentTransaction: { create: createAuditMock }
      } as unknown as PrismaService

      const publishMock = jest.fn()
      const eventBus = { publish: publishMock } as unknown as EventBus

      return {
        service: new PaymentService(
          paymentRepository,
          gatewayFactory,
          prisma,
          eventBus
        ),
        saveMock,
        createAuditMock,
        publishMock,
        gatewayMock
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
          method: 'STRIPE',
          idempotencyKey: 'idem-4'
        })
      ).rejects.toThrow(ConflictException)
    })

    const cod = {
      orderId: '10',
      userId: 'clerk_1',
      amount: 500000,
      currency: 'VND',
      method: 'COD',
      idempotencyKey: 'cod-1'
    }

    it('creates COD with audit and publishes the buyer event without a gateway', async () => {
      const { service, saveMock, createAuditMock, publishMock, gatewayMock } =
        makeService({
          ...baseOrder,
          codInitExpiresAt: new Date(Date.now() + 60_000)
        })

      await expect(service.initializePayment(cod)).resolves.toEqual({
        paymentId: '52'
      })
      expect(saveMock).toHaveBeenCalledTimes(1)
      expect(createAuditMock).toHaveBeenCalledWith({
        data: { paymentId: 52, status: 'PENDING' }
      })
      expect(publishMock).toHaveBeenCalledTimes(1)
      expect(gatewayMock).not.toHaveBeenCalled()
    })

    it.each(['PENDING', 'COMPLETED'])(
      'replays a %s COD payment after the initialization deadline',
      async (status) => {
        const { service, saveMock, publishMock } = makeService({
          ...baseOrder,
          codInitExpiresAt: new Date(Date.now() - 1000),
          payment: {
            id: 52,
            method: 'COD',
            status,
            currency: 'VND',
            amount: 500000
          }
        })
        await expect(service.initializePayment(cod)).resolves.toEqual({
          paymentId: '52'
        })
        expect(saveMock).not.toHaveBeenCalled()
        expect(publishMock).not.toHaveBeenCalled()
      }
    )

    it('rejects an order at its cutoff without invoking the payment repository', async () => {
      const { service, saveMock } = makeService({
        ...baseOrder,
        codInitExpiresAt: new Date()
      })
      await expect(service.initializePayment(cod)).rejects.toThrow(
        'COD_INIT_EXPIRED'
      )
      expect(saveMock).not.toHaveBeenCalled()
    })

    it('rejects other currencies, other methods and legacy COD setup', async () => {
      const { service, saveMock } = makeService({
        ...baseOrder,
        codInitExpiresAt: new Date(Date.now() + 60_000)
      })
      await expect(
        service.initializePayment({ ...cod, currency: 'USD' })
      ).rejects.toThrow(BadRequestException)
      await expect(
        service.initializePayment({ ...cod, method: 'STRIPE' })
      ).rejects.toThrow(BadRequestException)
      await expect(
        makeService().service.initializePayment(cod)
      ).rejects.toThrow(ConflictException)
      expect(saveMock).not.toHaveBeenCalled()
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
