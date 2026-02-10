import { Injectable } from '@nestjs/common'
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
  constructor(private readonly commandBus: CommandBus) {}

  async reserveStock(requests: ReserveStockRequest[]): Promise<void> {
    for (const request of requests) {
      const command = new ReserveStockCommand(
        request.sku,
        request.amount,
        request.reason
      )
      await this.commandBus.execute(command)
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
