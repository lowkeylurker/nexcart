import { type Prisma } from '@prisma/client'

export interface ReserveStockRequest {
  sku: string
  amount: number
  reason?: string
}

export interface IInventoryServiceAdapter {
  reserveStock(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void>
  releaseStock(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void>
  confirmSale(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void>
}
