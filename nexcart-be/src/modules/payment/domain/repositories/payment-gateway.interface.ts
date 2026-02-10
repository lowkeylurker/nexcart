import { Money } from '../value-objects/money.vo'

export interface GatewayResponse {
  success: boolean
  paymentIntentId?: string
  clientSecret?: string
  checkoutUrl?: string
  error?: string
}

export interface IPaymentGateway {
  createPaymentIntent(
    amount: Money,
    orderId: string,
    metadata?: Record<string, any>
  ): Promise<GatewayResponse>

  verifyWebhookSignature(payload: any, headers: any): boolean

  getProviderName(): string
}
