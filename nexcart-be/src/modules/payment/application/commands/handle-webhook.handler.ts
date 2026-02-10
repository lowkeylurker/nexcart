import { Inject, BadRequestException, Logger } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { HandleWebhookCommand } from './handle-webhook.command'
import { IPaymentGateway } from '../../domain/repositories/payment-gateway.interface'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'
import { PaymentGatewayFactory } from '../../infrastructure/gateways/payment-gateway.factory'

// Type definitions for webhook payloads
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

@CommandHandler(HandleWebhookCommand)
export class HandleWebhookHandler
  implements ICommandHandler<HandleWebhookCommand, void>
{
  private readonly logger = new Logger(HandleWebhookHandler.name)

  constructor(
    @Inject('IPaymentRepository')
    private readonly paymentRepository: IPaymentRepository,
    @Inject('PaymentGatewayFactory')
    private readonly gatewayFactory: PaymentGatewayFactory,
    private readonly prisma: PrismaService
  ) {}

  async execute(command: HandleWebhookCommand): Promise<void> {
    const { provider, payload, headers } = command

    this.logger.log(`Received webhook from ${provider}`)

    // Get the appropriate gateway
    const gateway: IPaymentGateway = this.gatewayFactory.getGateway(provider)

    // Verify webhook signature
    const isValid = gateway.verifyWebhookSignature(payload, headers)
    if (!isValid) {
      this.logger.error(`Invalid webhook signature from ${provider}`)
      throw new BadRequestException('Invalid webhook signature')
    }

    // Extract relevant data from webhook payload
    const { eventType, gatewayTransactionId, orderId, status } =
      this.extractWebhookData(provider, payload)

    this.logger.log(
      `Processing ${eventType} for transaction ${gatewayTransactionId}`
    )

    // Find payment by orderId or gatewayTransactionId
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

    // Get numeric ID for database transaction record
    // The Payment aggregate getId() returns string, but DB expects number
    const paymentIdStr = payment.getId()
    const paymentIdNum = parseInt(paymentIdStr, 10)

    if (isNaN(paymentIdNum)) {
      this.logger.error(`Invalid payment ID format: ${paymentIdStr}`)
      return
    }

    // Create transaction record for audit
    await this.prisma.paymentTransaction.create({
      data: {
        paymentId: paymentIdNum,
        gatewayTransactionId,
        rawResponse: payload as object,
        status: status || eventType
      }
    })

    // Update payment status based on event
    switch (eventType) {
      case 'payment_intent.succeeded':
      case 'charge.succeeded':
      case 'payment.completed':
        if (payment.isPending()) {
          payment.complete(gatewayTransactionId)
          await this.paymentRepository.save(payment)

          // Publish domain events
          const domainEvents = payment.getDomainEvents()
          // Events will be handled by event handlers registered in the module
          this.logger.log(
            `Payment completed, ${domainEvents.length} domain events queued`
          )
          payment.clearDomainEvents()
        }
        break

      case 'payment_intent.payment_failed':
      case 'charge.failed':
      case 'payment.failed':
        payment.fail('Payment failed at gateway')
        await this.paymentRepository.save(payment)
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
