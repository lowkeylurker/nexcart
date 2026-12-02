import { Injectable } from '@nestjs/common'
import { type Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { InventoryMapper } from './inventory.mapper'
import { InventoryItem } from '../../domain/aggregates/inventory-item.aggregate'
import { ConcurrencyError } from '../../domain/errors/concurrency.error'
import { IInventoryRepository } from '../../domain/ports/i-inventory.repository'

@Injectable()
export class PrismaInventoryRepository implements IInventoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<InventoryItem | null> {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id },
      include: {
        stockTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    })

    if (!item) {
      return null
    }

    return InventoryMapper.toDomain(item)
  }

  async findBySku(
    sku: string,
    db: Prisma.TransactionClient = this.prisma
  ): Promise<InventoryItem | null> {
    const item = await db.inventoryItem.findFirst({
      where: { sku },
      include: {
        stockTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    })

    if (!item) {
      return null
    }

    return InventoryMapper.toDomain(item)
  }

  async findByProductId(productId: string): Promise<InventoryItem[]> {
    const items = await this.prisma.inventoryItem.findMany({
      where: { productId },
      include: {
        stockTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    })

    return items.map((item) => InventoryMapper.toDomain(item))
  }

  async save(
    item: InventoryItem,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    if (!tx) {
      return this.prisma.$transaction((db) => this.save(item, db))
    }
    const { inventoryItem, transactions } = InventoryMapper.toPersistence(item)

    const currentVersion = item.getVersion()

    const result = await tx.inventoryItem.updateMany({
      where: {
        id: inventoryItem.id,
        version: currentVersion - 1
      },
      data: {
        quantity: inventoryItem.quantity,
        reserved: inventoryItem.reserved,
        version: currentVersion,
        location: inventoryItem.location
      }
    })

    if (result.count === 0) {
      throw new ConcurrencyError(inventoryItem.id!, currentVersion)
    }

    if (transactions.length > 0) {
      await tx.stockTransaction.createMany({
        data: transactions.map((t) => ({
          inventoryItemId: inventoryItem.id!,
          type: t.type,
          delta: t.delta,
          reason: t.reason
        }))
      })
    }
  }

  async create(item: InventoryItem): Promise<InventoryItem> {
    const { inventoryItem, transactions } = InventoryMapper.toPersistence(item)

    const created = await this.prisma.inventoryItem.create({
      data: {
        id: inventoryItem.id,
        productId: inventoryItem.productId,
        sku: inventoryItem.sku,
        quantity: inventoryItem.quantity,
        reserved: inventoryItem.reserved,
        version: inventoryItem.version,
        location: inventoryItem.location,
        stockTransactions: {
          create: transactions.map((t) => ({
            type: t.type,
            delta: t.delta,
            reason: t.reason
          }))
        }
      },
      include: {
        stockTransactions: true
      }
    })

    return InventoryMapper.toDomain(created)
  }
}
