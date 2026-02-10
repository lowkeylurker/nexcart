import { Inject, ConflictException } from '@nestjs/common'
import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs'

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
    private readonly eventBus: EventBus
  ) {}

  async execute(
    command: InitializePaymentCommand
  ): Promise<InitializePaymentResult> {
    const { orderId, userId, amount, currency, method, idempotencyKey } =
      command

    // Idempotency check - prevent duplicate payments
    const existingPayment = await this.paymentRepository.findByOrderId(orderId)
    if (existingPayment && existingPayment.isPending()) {
      throw new ConflictException(`Payment already exists for order ${orderId}`)
    }

    // Create payment aggregate
    const money = Money.create(amount, currency)
    const paymentMethod = PaymentMethod[method as keyof typeof PaymentMethod]
    const payment = Payment.create(orderId, userId, money, paymentMethod)

    // Save payment
    const savedPayment = await this.paymentRepository.save(payment)

    // Handle different payment methods
    const result: InitializePaymentResult = {
      paymentId: savedPayment.getId()
    }

    if (method === 'COD') {
      // Cash on delivery - no external gateway needed
      return result
    }

    // Get appropriate gateway
    const gateway: IPaymentGateway = this.gatewayFactory.getGateway(method)

    // Create payment intent with gateway
    const gatewayResponse = await gateway.createPaymentIntent(money, orderId, {
      userId,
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
