import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { ReleaseStockCommand } from './release-stock.command'
import { ConcurrencyError } from '../../domain/errors/concurrency.error'
import { IInventoryRepository } from '../../domain/ports/i-inventory.repository'

@Injectable()
@CommandHandler(ReleaseStockCommand)
export class ReleaseStockHandler
  implements ICommandHandler<ReleaseStockCommand>
{
  private readonly MAX_RETRIES = 3

  constructor(
    @Inject('IInventoryRepository')
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async execute(command: ReleaseStockCommand): Promise<void> {
    let retries = 0

    while (retries < this.MAX_RETRIES) {
      try {
        const item = await this.inventoryRepository.findBySku(command.sku)
        if (!item) {
          throw new HttpException(
            `Inventory item not found for SKU: ${command.sku}`,
            HttpStatus.NOT_FOUND
          )
        }

        item.releaseStock(command.amount, command.reason)

        await this.inventoryRepository.save(item)
        return
      } catch (error) {
        if (error instanceof ConcurrencyError) {
          retries++
          if (retries >= this.MAX_RETRIES) {
            throw new HttpException(
              'Failed to release stock due to concurrent modifications',
              HttpStatus.CONFLICT
            )
          }
          await new Promise((resolve) => setTimeout(resolve, 50 * retries))
        } else {
          throw error
        }
      }
    }
  }
}
