import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { Payment, PaymentMethod } from './domain/aggregates/payment.aggregate'
import { IPaymentGateway } from './domain/repositories/payment-gateway.interface'
import { IPaymentRepository } from './domain/repositories/payment.repository.interface'
import { Money } from './domain/value-objects/money.vo'
import { PaymentGatewayFactory } from './infrastructure/gateways/payment-gateway.factory'

export interface InitializePaymentInput {
  orderId: string
  userId: string
  amount: number
  currency: string
  method: string
  idempotencyKey: string
}

export interface InitializePaymentResult {
  paymentId: string
  checkoutUrl?: string
  clientSecret?: string
}

interface WebhookData {
  eventType: string
  gatewayTransactionId: string
  orderId: string | undefined
  status: string
}

interface StripeWebhookPayload {
  type: string
  data?: {
    object?: {
      id?: string
      status?: string
      metadata?: {
        orderId?: string
      }
    }
  }
}

interface MomoWebhookPayload {
  resultCode: number
  transId: string
  orderId: string
  message: string
}

interface GenericWebhookPayload {
  transactionId?: string
  orderId?: string
  status?: string
}

/**
 * Coordinates payment initialization, webhook processing, and payment event emission.
 */
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name)

  constructor(
    @Inject('IPaymentRepository')
    private readonly paymentRepository: IPaymentRepository,
    @Inject('PaymentGatewayFactory')
    private readonly gatewayFactory: PaymentGatewayFactory,
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus
  ) {}

  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    const { orderId, userId, amount, currency, method, idempotencyKey } = input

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

    const existingPayment = await this.paymentRepository.findByOrderId(orderId)
    if (
      existingPayment &&
      (existingPayment.isPending() || existingPayment.isCompleted())
    ) {
      throw new ConflictException(`Payment already exists for order ${orderId}`)
    }

    const money = Money.create(amount, currency)
    const paymentMethod = PaymentMethod[method as keyof typeof PaymentMethod]
    const payment = Payment.create(
      orderId,
      order.buyer.userId,
      money,
      paymentMethod
    )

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

  async handleWebhook(
    provider: string,
    payload: unknown,
    headers: Record<string, string | string[] | undefined>
  ): Promise<void> {
    this.logger.log(`Received webhook from ${provider}`)

    const gateway: IPaymentGateway = this.gatewayFactory.getGateway(provider)

    const isValid = gateway.verifyWebhookSignature(payload, headers)
    if (!isValid) {
      this.logger.error(`Invalid webhook signature from ${provider}`)
      throw new BadRequestException('Invalid webhook signature')
    }

    const { eventType, gatewayTransactionId, orderId, status } =
      this.extractWebhookData(provider, payload)

    this.logger.log(
      `Processing ${eventType} for transaction ${gatewayTransactionId}`
    )

    const payment = orderId
      ? await this.paymentRepository.findByOrderId(orderId)
      : await this.paymentRepository.findByGatewayTransactionId(
          gatewayTransactionId
        )

    if (!payment) {
      this.logger.warn(
        `Payment not found for transaction ${gatewayTransactionId}`
      )
      return
    }

    const paymentIdStr = payment.getId()
    const paymentIdNum = parseInt(paymentIdStr, 10)

    if (isNaN(paymentIdNum)) {
      this.logger.error(`Invalid payment ID format: ${paymentIdStr}`)
      return
    }

    await this.prisma.paymentTransaction.create({
      data: {
        paymentId: paymentIdNum,
        gatewayTransactionId,
        rawResponse: payload as object,
        status: status || eventType
      }
    })

    switch (eventType) {
      case 'payment_intent.succeeded':
      case 'charge.succeeded':
      case 'payment.completed':
        if (payment.isPending()) {
          payment.complete(gatewayTransactionId)
          await this.paymentRepository.save(payment)
        }
        break

      case 'payment_intent.payment_failed':
      case 'charge.failed':
      case 'payment.failed':
        if (!payment.isCompleted()) {
          payment.fail('Payment failed at gateway')
          await this.paymentRepository.save(payment)
        }
        break

      case 'charge.refunded':
      case 'payment.refunded':
        if (payment.canBeRefunded()) {
          payment.refund()
          await this.paymentRepository.save(payment)
        }
        break

      default:
        this.logger.warn(`Unhandled webhook event type: ${eventType}`)
    }

    const domainEvents = payment.getDomainEvents()
    if (domainEvents.length > 0) {
      await this.eventBus.publishAll(domainEvents)
      payment.clearDomainEvents()
    }

    this.logger.log(`Webhook processed successfully for ${provider}`)
  }

  private extractWebhookData(provider: string, payload: unknown): WebhookData {
    switch (provider.toUpperCase()) {
      case 'STRIPE': {
        const stripePayload = payload as StripeWebhookPayload
        return {
          eventType: stripePayload.type || 'unknown',
          gatewayTransactionId: stripePayload.data?.object?.id || '',
          orderId: stripePayload.data?.object?.metadata?.orderId,
          status: stripePayload.data?.object?.status || ''
        }
      }
      case 'MOMO': {
        const momoPayload = payload as MomoWebhookPayload
        return {
          eventType:
            momoPayload.resultCode === 0
              ? 'payment.completed'
              : 'payment.failed',
          gatewayTransactionId: momoPayload.transId || '',
          orderId: momoPayload.orderId,
          status: momoPayload.message || ''
        }
      }
      default: {
        const genericPayload = payload as GenericWebhookPayload
        return {
          eventType: 'unknown',
          gatewayTransactionId: genericPayload.transactionId || '',
          orderId: genericPayload.orderId,
          status: genericPayload.status || ''
        }
      }
    }
  }
}
