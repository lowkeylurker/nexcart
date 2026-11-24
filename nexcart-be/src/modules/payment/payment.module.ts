import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaModule } from 'prisma/prisma.module'

import { HandleWebhookHandler } from './application/commands/handle-webhook.handler'
import { InitializePaymentHandler } from './application/commands/initialize-payment.handler'
import { CodPaymentGateway } from './infrastructure/gateways/cod-payment.gateway'
import { PaymentGatewayFactory } from './infrastructure/gateways/payment-gateway.factory'
import { StripePaymentGateway } from './infrastructure/gateways/stripe-payment.gateway'
import { PrismaPaymentRepository } from './infrastructure/persistence/prisma-payment.repository'
import { PaymentController } from './payment.controller'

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
  providers: [...CommandHandlers, ...Repositories, ...Gateways],
  exports: ['IPaymentRepository']
})
export class PaymentModule {}
