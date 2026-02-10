import { InventoryItem } from '../aggregates/inventory-item.aggregate'

export interface IInventoryRepository {
  findById(id: string): Promise<InventoryItem | null>
  findBySku(sku: string): Promise<InventoryItem | null>
  findByProductId(productId: string): Promise<InventoryItem[]>
  save(item: InventoryItem): Promise<void>
  create(item: InventoryItem): Promise<InventoryItem>
}
