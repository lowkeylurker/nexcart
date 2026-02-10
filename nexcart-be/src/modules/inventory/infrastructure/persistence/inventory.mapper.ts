import { Injectable } from '@nestjs/common'
import {
  InventoryItem as PrismaInventoryItem,
  StockTransaction as PrismaStockTransaction
} from '@prisma/client'

import { InventoryItem } from '../../domain/aggregates/inventory-item.aggregate'

type PrismaInventoryWithTransactions = PrismaInventoryItem & {
  stockTransactions?: PrismaStockTransaction[]
}

@Injectable()
export class InventoryMapper {
  static toDomain(prismaItem: PrismaInventoryWithTransactions): InventoryItem {
    const item = new InventoryItem(
      prismaItem.id,
      prismaItem.productId,
      prismaItem.sku,
      prismaItem.quantity,
      prismaItem.reserved,
      prismaItem.version,
      prismaItem.location,
      prismaItem.createdAt,
      prismaItem.updatedAt
    )

    return item
  }

  static toPersistence(item: InventoryItem): {
    inventoryItem: Omit<
      PrismaInventoryItem,
      'id' | 'createdAt' | 'updatedAt'
    > & { id?: string }
    transactions: Array<
      Omit<PrismaStockTransaction, 'id' | 'inventoryItemId' | 'createdAt'>
    >
  } {
    const transactions = item.getTransactions()

    return {
      inventoryItem: {
        id: item.getId(),
        productId: item.getProductId(),
        sku: item.getSku(),
        quantity: item.getQuantity(),
        reserved: item.getReserved(),
        version: item.getVersion(),
        location: item.getLocation()
      },
      transactions: transactions.map((t) => ({
        type: t.getType() as any,
        delta: t.getDelta(),
        reason: t.getReason()
      }))
    }
  }
}
