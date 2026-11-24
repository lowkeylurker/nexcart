import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  NotFoundException
} from '@nestjs/common'
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { InitializePaymentCommand } from './initialize-payment.command'
import {
  Payment,
  PaymentMethod
} from '../../domain/aggregates/payment.aggregate'
import { IPaymentGateway } from '../../domain/repositories/payment-gateway.interface'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'
import { Money } from '../../domain/value-objects/money.vo'

interface InitializePaymentResult {
  paymentId: string
  checkoutUrl?: string
  clientSecret?: string
}

@CommandHandler(InitializePaymentCommand)
export class InitializePaymentHandler
  implements ICommandHandler<InitializePaymentCommand, InitializePaymentResult>
{
  constructor(
    @Inject('IPaymentRepository')
    private readonly paymentRepository: IPaymentRepository,
    @Inject('PaymentGatewayFactory')
    private readonly gatewayFactory: any,
    private readonly eventBus: EventBus,
    private readonly prisma: PrismaService
  ) {}

  async execute(
    command: InitializePaymentCommand
  ): Promise<InitializePaymentResult> {
    const { orderId, userId, amount, currency, method, idempotencyKey } =
      command

    const orderIdNum = parseInt(orderId, 10)
    if (isNaN(orderIdNum)) {
      throw new BadRequestException('Invalid orderId')
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderIdNum },
      include: {
        buyer: {
          include: {
            user: {
              select: { id: true, clerkId: true }
            }
          }
        }
      }
    })

    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`)
    }

    if (order.buyer.user.clerkId !== userId && order.buyer.userId !== userId) {
      throw new ForbiddenException('You do not own this order')
    }

    if (amount !== order.finalPrice) {
      throw new BadRequestException('Payment amount does not match order total')
    }

    // Idempotency check - prevent duplicate payments
    const existingPayment = await this.paymentRepository.findByOrderId(orderId)
    if (
      existingPayment &&
      (existingPayment.isPending() || existingPayment.isCompleted())
    ) {
      throw new ConflictException(`Payment already exists for order ${orderId}`)
    }

    // Create payment aggregate using internal buyer userId
    const money = Money.create(amount, currency)
    const paymentMethod = PaymentMethod[method as keyof typeof PaymentMethod]
    const payment = Payment.create(
      orderId,
      order.buyer.userId,
      money,
      paymentMethod
    )

    // Save payment
    const savedPayment = await this.paymentRepository.save(payment)

    const result: InitializePaymentResult = {
      paymentId: savedPayment.getId()
    }

    if (method === 'COD') {
      return result
    }

    const gateway: IPaymentGateway = this.gatewayFactory.getGateway(method)

    const gatewayResponse = await gateway.createPaymentIntent(money, orderId, {
      userId: order.buyer.userId,
      paymentId: savedPayment.getId(),
      idempotencyKey
    })

    if (!gatewayResponse.success) {
      payment.fail(gatewayResponse.error || 'Gateway error')
      await this.paymentRepository.save(payment)
      throw new Error(`Payment initialization failed: ${gatewayResponse.error}`)
    }

    result.checkoutUrl = gatewayResponse.checkoutUrl
    result.clientSecret = gatewayResponse.clientSecret

    return result
  }
}
