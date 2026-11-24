import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'

import { PrismaService } from 'prisma/prisma.service'
import { InventoryModule } from '../inventory/inventory.module'
import { CatalogModule } from '../catalog/catalog.module'

import { CartController } from './cart.controller'
import { OrderController } from './order.controller'

import { AddToCartHandler } from './application/commands/add-to-cart.handler'
import { RemoveFromCartHandler } from './application/commands/remove-from-cart.handler'
import { UpdateCartItemHandler } from './application/commands/update-cart-item.handler'
import { PlaceOrderHandler } from './application/commands/place-order.handler'
import { PaymentEventsOrderHandler } from './application/events/payment-events-order.handler'

import { GetCartHandler } from './application/queries/get-cart.handler'
import { GetOrderHandler } from './application/queries/get-order.handler'
import { ListUserOrdersHandler } from './application/queries/list-user-orders.handler'

import { PrismaCartRepository } from './infrastructure/persistence/prisma-cart.repository'
import { PrismaOrderRepository } from './infrastructure/persistence/prisma-order.repository'
import { InventoryServiceAdapter } from './infrastructure/adapters/inventory-service.adapter'
import { CatalogServiceAdapter } from './infrastructure/adapters/catalog-service.adapter'

import { CommonModule } from '~/common/common.module'

const CommandHandlers = [
  AddToCartHandler,
  RemoveFromCartHandler,
  UpdateCartItemHandler,
  PlaceOrderHandler
]

const QueryHandlers = [GetCartHandler, GetOrderHandler, ListUserOrdersHandler]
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
    ...CommandHandlers,
    ...QueryHandlers,
    ...EventHandlers,
    ...Repositories,
    ...Adapters
  ],
  exports: []
})
export class SalesModule {}
