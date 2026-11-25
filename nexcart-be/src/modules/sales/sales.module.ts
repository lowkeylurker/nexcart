import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CatalogModule } from '../catalog/catalog.module'
import { InventoryModule } from '../inventory/inventory.module'
import { PaymentEventsOrderHandler } from './application/events/payment-events-order.handler'
import { CartController } from './cart.controller'
import { CartService } from './cart.service'
import { CatalogServiceAdapter } from './infrastructure/adapters/catalog-service.adapter'
import { InventoryServiceAdapter } from './infrastructure/adapters/inventory-service.adapter'
import { PrismaCartRepository } from './infrastructure/persistence/prisma-cart.repository'
import { PrismaOrderRepository } from './infrastructure/persistence/prisma-order.repository'
import { OrderController } from './order.controller'
import { OrderService } from './order.service'

import { CommonModule } from '~/common/common.module'

const EventHandlers = [PaymentEventsOrderHandler]

const Repositories = [
  {
    provide: 'ICartRepository',
    useClass: PrismaCartRepository
  },
  {
    provide: 'IOrderRepository',
    useClass: PrismaOrderRepository
  }
]

const Adapters = [
  {
    provide: 'IInventoryServiceAdapter',
    useClass: InventoryServiceAdapter
  },
  {
    provide: 'ICatalogServiceAdapter',
    useClass: CatalogServiceAdapter
  }
]

@Module({
  imports: [CommonModule, CqrsModule, InventoryModule, CatalogModule],
  controllers: [CartController, OrderController],
  providers: [
    PrismaService,
    CartService,
    OrderService,
    ...EventHandlers,
    ...Repositories,
    ...Adapters
  ],
  exports: []
})
export class SalesModule {}
