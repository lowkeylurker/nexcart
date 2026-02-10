import { Inject, Injectable } from '@nestjs/common'

import { CreatePaymentDto } from './dtos/create-payment.dto'
import { IPaymentStrategy } from './interfaces/payment-strategy.interface'

export enum PaymentMethod {
  MOMO = 'MOMO',
  ZALO = 'ZALO',
  STRIPE = 'STRIPE'
}

@Injectable()
export class PaymentService {
  private strategies: Map<PaymentMethod, IPaymentStrategy> = new Map()
  constructor(@Inject('PAYMENT_STRATEGIES') strategies: IPaymentStrategy[]) {
    // Convert the array of strategies into a Map for O(1) lookup
    strategies.forEach((strategy) => {
      this.strategies.set(strategy.name, strategy)
    })
  }
  async createPaymentUrl(createPaymentDto: CreatePaymentDto): Promise<string> {
    const strategy = this.strategies.get(createPaymentDto.method)
    if (!strategy) {
      throw new Error(
        `Payment method ${createPaymentDto.method} not supported.`
      )
    }
    return strategy.createPaymentUrl(createPaymentDto)
  }
}
