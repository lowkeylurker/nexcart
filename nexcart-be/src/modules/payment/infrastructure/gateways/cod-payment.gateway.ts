import { Injectable, Logger } from '@nestjs/common'
import {
  IPaymentGateway,
  GatewayResponse
} from '../../domain/repositories/payment-gateway.interface'
import { Money } from '../../domain/value-objects/money.vo'

@Injectable()
export class CodPaymentGateway implements IPaymentGateway {
  private readonly logger = new Logger(CodPaymentGateway.name)

  async createPaymentIntent(
    amount: Money,
    orderId: string,
    metadata?: Record<string, any>
  ): Promise<GatewayResponse> {
    this.logger.log(`Creating COD payment for order ${orderId}`)

    // Cash on Delivery doesn't need external gateway
    // Payment will be completed when delivery is confirmed
    return {
      success: true,
      paymentIntentId: `cod_${orderId}_${Date.now()}`
    }
  }

  verifyWebhookSignature(payload: any, headers: any): boolean {
    // COD doesn't have webhooks
    return true
  }

  getProviderName(): string {
    return 'COD'
  }
}
