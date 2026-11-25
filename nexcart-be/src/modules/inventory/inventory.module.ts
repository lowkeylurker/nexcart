import { Module } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { PrismaInventoryRepository } from './infrastructure/persistence/prisma-inventory.repository'
import { InventoryController } from './inventory.controller'
import { InventoryService } from './inventory.service'

import { CommonModule } from '~/common/common.module'

@Module({
  imports: [CommonModule],
  controllers: [InventoryController],
  providers: [
    PrismaService,
    InventoryService,
    {
      provide: 'IInventoryRepository',
      useClass: PrismaInventoryRepository
    }
  ],
  exports: ['IInventoryRepository', InventoryService]
})
export class InventoryModule {}
