import { Injectable } from '@nestjs/common'
import { IPaymentGateway } from '../../domain/repositories/payment-gateway.interface'
import { StripePaymentGateway } from './stripe-payment.gateway'
import { CodPaymentGateway } from './cod-payment.gateway'

@Injectable()
export class PaymentGatewayFactory {
  constructor(
    private readonly stripeGateway: StripePaymentGateway,
    private readonly codGateway: CodPaymentGateway
  ) {}

  getGateway(method: string): IPaymentGateway {
    switch (method.toUpperCase()) {
      case 'STRIPE':
        return this.stripeGateway
      case 'COD':
        return this.codGateway
      case 'MOMO':
        // TODO: Implement MoMo gateway
        throw new Error('MoMo gateway not implemented yet')
      default:
        throw new Error(`Unsupported payment method: ${method}`)
    }
  }
}
