import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaModule } from 'prisma/prisma.module'

import { PaymentService } from './payment.service'
import { MomoStrategy } from './strategies/momo.strategy'

// DDD Architecture
import { PaymentController } from './payment.controller'
import { InitializePaymentHandler } from './application/commands/initialize-payment.handler'
import { HandleWebhookHandler } from './application/commands/handle-webhook.handler'
import { PrismaPaymentRepository } from './infrastructure/persistence/prisma-payment.repository'
import { StripePaymentGateway } from './infrastructure/gateways/stripe-payment.gateway'
import { CodPaymentGateway } from './infrastructure/gateways/cod-payment.gateway'
import { PaymentGatewayFactory } from './infrastructure/gateways/payment-gateway.factory'

const CommandHandlers = [InitializePaymentHandler, HandleWebhookHandler]

const Repositories = [
  {
    provide: 'IPaymentRepository',
    useClass: PrismaPaymentRepository
  }
]

const Gateways = [
  StripePaymentGateway,
  CodPaymentGateway,
  {
    provide: 'PaymentGatewayFactory',
    useClass: PaymentGatewayFactory
  }
]

@Module({
  imports: [ConfigModule, CqrsModule, PrismaModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    MomoStrategy,
    ...CommandHandlers,
    ...Repositories,
    ...Gateways,

    // This provider collects all strategies into an array
    {
      provide: 'PAYMENT_STRATEGIES',
      useFactory: (
        momo: MomoStrategy
        // zalo: ZaloStrategy
      ) => [momo],
      inject: [
        MomoStrategy
        // ZaloStrategy
      ]
    }
  ],
  exports: [PaymentService, 'IPaymentRepository']
})
export class PaymentModule {}
