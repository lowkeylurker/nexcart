import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { AdjustStockHandler } from './application/commands/adjust-stock.handler'
import { ConfirmSaleHandler } from './application/commands/confirm-sale.handler'
import { CreateInventoryItemHandler } from './application/commands/create-inventory-item.handler'
import { ReleaseStockHandler } from './application/commands/release-stock.handler'
import { ReserveStockHandler } from './application/commands/reserve-stock.handler'
import { GetInventoryHandler } from './application/queries/get-inventory.handler'
import { PrismaInventoryRepository } from './infrastructure/persistence/prisma-inventory.repository'
import { InventoryController } from './inventory.controller'

import { CommonModule } from '~/common/common.module'

const CommandHandlers = [
  AdjustStockHandler,
  ReserveStockHandler,
  ReleaseStockHandler,
  ConfirmSaleHandler,
  CreateInventoryItemHandler
]

const QueryHandlers = [GetInventoryHandler]

const Repositories = [
  {
    provide: 'IInventoryRepository',
    useClass: PrismaInventoryRepository
  }
]

@Module({
  imports: [CommonModule, CqrsModule],
  controllers: [InventoryController],
  providers: [
    PrismaService,
    ...CommandHandlers,
    ...QueryHandlers,
    ...Repositories
  ],
  exports: ['IInventoryRepository']
})
export class InventoryModule {}
