export interface ReserveStockRequest {
  sku: string
  amount: number
  reason?: string
}

export interface IInventoryServiceAdapter {
  reserveStock(requests: ReserveStockRequest[]): Promise<void>
  releaseStock(requests: ReserveStockRequest[]): Promise<void>
  confirmSale(requests: ReserveStockRequest[]): Promise<void>
}
