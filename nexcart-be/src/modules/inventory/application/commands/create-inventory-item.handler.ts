import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { CreateInventoryItemCommand } from './create-inventory-item.command'
import { InventoryItem } from '../../domain/aggregates/inventory-item.aggregate'
import { IInventoryRepository } from '../../domain/ports/i-inventory.repository'

@Injectable()
@CommandHandler(CreateInventoryItemCommand)
export class CreateInventoryItemHandler
  implements ICommandHandler<CreateInventoryItemCommand, InventoryItem>
{
  constructor(
    @Inject('IInventoryRepository')
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async execute(command: CreateInventoryItemCommand): Promise<InventoryItem> {
    const existing = await this.inventoryRepository.findBySku(command.sku)
    if (existing) {
      throw new HttpException(
        `Inventory item with SKU ${command.sku} already exists`,
        HttpStatus.CONFLICT
      )
    }

    const item = InventoryItem.create(
      command.productId,
      command.sku,
      command.location
    )

    if (command.initialQuantity > 0) {
      item.addStock(command.initialQuantity, 'Initial stock')
    }

    return this.inventoryRepository.create(item)
  }
}
