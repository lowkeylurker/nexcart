import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { ConfirmSaleCommand } from './confirm-sale.command'
import { ConcurrencyError } from '../../domain/errors/concurrency.error'
import { IInventoryRepository } from '../../domain/ports/i-inventory.repository'

@Injectable()
@CommandHandler(ConfirmSaleCommand)
export class ConfirmSaleHandler implements ICommandHandler<ConfirmSaleCommand> {
  private readonly MAX_RETRIES = 3

  constructor(
    @Inject('IInventoryRepository')
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async execute(command: ConfirmSaleCommand): Promise<void> {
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

        item.confirmSale(command.amount, command.reason)

        await this.inventoryRepository.save(item)
        return
      } catch (error) {
        if (error instanceof ConcurrencyError) {
          retries++
          if (retries >= this.MAX_RETRIES) {
            throw new HttpException(
              'Failed to confirm sale due to concurrent modifications',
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
