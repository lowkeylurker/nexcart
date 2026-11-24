import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException
} from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { InitializePaymentCommand } from './initialize-payment.command'
import { InitializePaymentHandler } from './initialize-payment.handler'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'

describe('InitializePaymentHandler', () => {
  const baseOrder = {
    id: 10,
    finalPrice: 500000,
    buyer: {
      userId: 'user-uuid-1',
      user: { id: 'user-uuid-1', clerkId: 'clerk_1' }
    }
  }

  function makeHandler(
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
    }

    const prisma = {
      order: {
        findUnique: jest.fn().mockResolvedValue(orderRow)
      }
    } as unknown as PrismaService

    const eventBus = { publish: jest.fn() } as unknown as EventBus

    return {
      handler: new InitializePaymentHandler(
        paymentRepository,
        gatewayFactory,
        eventBus,
        prisma
      ),
      saveMock
    }
  }

  it('rejects unknown order with 404 NotFoundException', async () => {
    const { handler } = makeHandler(null)

    await expect(
      handler.execute(
        new InitializePaymentCommand(
          '10',
          'clerk_1',
          500000,
          'VND',
          'STRIPE',
          'idem-1'
        )
      )
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects non-owner caller with 403 ForbiddenException', async () => {
    const { handler } = makeHandler(baseOrder)

    await expect(
      handler.execute(
        new InitializePaymentCommand(
          '10',
          'other_clerk',
          500000,
          'VND',
          'STRIPE',
          'idem-2'
        )
      )
    ).rejects.toThrow(ForbiddenException)
  })

  it('rejects amount mismatch with 400 BadRequestException', async () => {
    const { handler } = makeHandler(baseOrder)

    await expect(
      handler.execute(
        new InitializePaymentCommand(
          '10',
          'clerk_1',
          1000,
          'VND',
          'STRIPE',
          'idem-3'
        )
      )
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects duplicate active payment with 409 ConflictException', async () => {
    const { handler } = makeHandler(baseOrder, {
      isPending: () => true,
      isCompleted: () => false
    })

    await expect(
      handler.execute(
        new InitializePaymentCommand(
          '10',
          'clerk_1',
          500000,
          'VND',
          'COD',
          'idem-4'
        )
      )
    ).rejects.toThrow(ConflictException)
  })

  it('creates COD payment without invoking gateway intent', async () => {
    const { handler, saveMock } = makeHandler(baseOrder, null)

    const result = await handler.execute(
      new InitializePaymentCommand(
        '10',
        'clerk_1',
        500000,
        'VND',
        'COD',
        'idem-5'
      )
    )

    expect(result.paymentId).toBeDefined()
    expect(saveMock).toHaveBeenCalledTimes(1)
  })
})
