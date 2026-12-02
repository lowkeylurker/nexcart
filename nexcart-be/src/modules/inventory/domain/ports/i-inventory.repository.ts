import { type Prisma } from '@prisma/client'

import { InventoryItem } from '../aggregates/inventory-item.aggregate'

export interface IInventoryRepository {
  findById(id: string): Promise<InventoryItem | null>
  findBySku(
    sku: string,
    tx?: Prisma.TransactionClient
  ): Promise<InventoryItem | null>
  findByProductId(productId: string): Promise<InventoryItem[]>
  save(item: InventoryItem, tx?: Prisma.TransactionClient): Promise<void>
  create(item: InventoryItem): Promise<InventoryItem>
}
