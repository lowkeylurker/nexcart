import { Injectable, Logger } from '@nestjs/common'
import { type Prisma } from '@prisma/client'

import { InventoryService } from '../../../inventory/inventory.service'
import {
  IInventoryServiceAdapter,
  ReserveStockRequest
} from '../../domain/ports/i-inventory-service.adapter'

@Injectable()
export class InventoryServiceAdapter implements IInventoryServiceAdapter {
  private readonly logger = new Logger(InventoryServiceAdapter.name)

  constructor(private readonly inventoryService: InventoryService) {}

  async reserveStock(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const reserved: ReserveStockRequest[] = []

    try {
      for (const request of requests) {
        await this.inventoryService.reserveStock(
          request.sku,
          request.amount,
          request.reason,
          ...(tx ? ([tx] as const) : [])
        )
        reserved.push(request)
      }
    } catch (error) {
      if (!tx && reserved.length > 0) {
        try {
          await this.releaseStock(
            reserved.map((r) => ({
              ...r,
              reason: `Compensating release: ${r.reason}`
            }))
          )
        } catch (releaseError) {
          this.logger.error(
            'Failed compensating stock release during reserveStock',
            releaseError
          )
        }
      }
      throw error
    }
  }

  async releaseStock(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    for (const request of requests) {
      await this.inventoryService.releaseStock(
        request.sku,
        request.amount,
        request.reason,
        ...(tx ? ([tx] as const) : [])
      )
    }
  }

  async confirmSale(
    requests: ReserveStockRequest[],
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    for (const request of requests) {
      await this.inventoryService.confirmSale(
        request.sku,
        request.amount,
        request.reason,
        ...(tx ? ([tx] as const) : [])
      )
    }
  }
}
