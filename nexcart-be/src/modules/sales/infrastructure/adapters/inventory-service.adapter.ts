import { Injectable, Logger } from '@nestjs/common'
import { CommandBus } from '@nestjs/cqrs'

import { ConfirmSaleCommand } from '../../../inventory/application/commands/confirm-sale.command'
import { ReleaseStockCommand } from '../../../inventory/application/commands/release-stock.command'
import { ReserveStockCommand } from '../../../inventory/application/commands/reserve-stock.command'
import {
  IInventoryServiceAdapter,
  ReserveStockRequest
} from '../../domain/ports/i-inventory-service.adapter'

@Injectable()
export class InventoryServiceAdapter implements IInventoryServiceAdapter {
  private readonly logger = new Logger(InventoryServiceAdapter.name)

  constructor(private readonly commandBus: CommandBus) {}

  async reserveStock(requests: ReserveStockRequest[]): Promise<void> {
    const reserved: ReserveStockRequest[] = []

    try {
      for (const request of requests) {
        const command = new ReserveStockCommand(
          request.sku,
          request.amount,
          request.reason
        )
        await this.commandBus.execute(command)
        reserved.push(request)
      }
    } catch (error) {
      if (reserved.length > 0) {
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

  async releaseStock(requests: ReserveStockRequest[]): Promise<void> {
    for (const request of requests) {
      const command = new ReleaseStockCommand(
        request.sku,
        request.amount,
        request.reason
      )
      await this.commandBus.execute(command)
    }
  }

  async confirmSale(requests: ReserveStockRequest[]): Promise<void> {
    for (const request of requests) {
      const command = new ConfirmSaleCommand(
        request.sku,
        request.amount,
        request.reason
      )
      await this.commandBus.execute(command)
    }
  }
}
