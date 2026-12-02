import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { type Prisma } from '@prisma/client'

import { InventoryItem } from './domain/aggregates/inventory-item.aggregate'
import { ConcurrencyError } from './domain/errors/concurrency.error'
import { InsufficientStockDomainError } from './domain/errors/insufficient-stock.error'
import { IInventoryRepository } from './domain/ports/i-inventory.repository'

export interface InventoryDto {
  id: string
  productId: string
  sku: string
  quantity: number
  reserved: number
  available: number
  location: string | null
}

export interface CreateInventoryItemInput {
  productId: string
  sku: string
  initialQuantity?: number
  location?: string | null
}

/**
 * Coordinates SKU inventory queries, initialization, and optimistic-lock mutations.
 */
@Injectable()
export class InventoryService {
  private readonly MAX_RETRIES = 3

  constructor(
    @Inject('IInventoryRepository')
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async getInventory(sku: string): Promise<InventoryDto> {
    const item = await this.inventoryRepository.findBySku(sku)
    if (!item) {
      throw new HttpException(
        `Inventory not found for SKU: ${sku}`,
        HttpStatus.NOT_FOUND
      )
    }

    return {
      id: item.getId(),
      productId: item.getProductId(),
      sku: item.getSku(),
      quantity: item.getQuantity(),
      reserved: item.getReserved(),
      available: item.getAvailableQuantity(),
      location: item.getLocation()
    }
  }

  async createInventoryItem(
    input: CreateInventoryItemInput
  ): Promise<InventoryItem> {
    const existing = await this.inventoryRepository.findBySku(input.sku)
    if (existing) {
      throw new HttpException(
        `Inventory item with SKU ${input.sku} already exists`,
        HttpStatus.CONFLICT
      )
    }

    const item = InventoryItem.create(
      input.productId,
      input.sku,
      input.location ?? undefined
    )

    if ((input.initialQuantity ?? 0) > 0) {
      item.addStock(input.initialQuantity ?? 0, 'Initial stock')
    }

    return this.inventoryRepository.create(item)
  }

  async adjustStock(
    sku: string,
    delta: number,
    reason?: string
  ): Promise<void> {
    await this.executeWithRetry(sku, 'adjust stock', (item) => {
      item.adjustStock(delta, reason ?? 'Manual adjustment')
    })
  }

  async reserveStock(
    sku: string,
    amount: number,
    reason?: string,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    await this.executeWithRetry(
      sku,
      'reserve stock',
      (item) => {
        try {
          item.reserveStock(amount, reason)
        } catch (error) {
          if (error instanceof InsufficientStockDomainError) {
            throw new HttpException(
              {
                message: error.message,
                sku: error.sku,
                requested: error.requested,
                available: error.available
              },
              HttpStatus.BAD_REQUEST
            )
          }
          throw error
        }
      },
      tx
    )
  }

  async releaseStock(
    sku: string,
    amount: number,
    reason?: string,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    await this.executeWithRetry(
      sku,
      'release stock',
      (item) => {
        item.releaseStock(amount, reason)
      },
      tx
    )
  }

  async confirmSale(
    sku: string,
    amount: number,
    reason?: string,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    await this.executeWithRetry(
      sku,
      'confirm sale',
      (item) => {
        item.confirmSale(amount, reason)
      },
      tx
    )
  }

  private async executeWithRetry(
    sku: string,
    actionLabel: string,
    mutate: (item: InventoryItem) => void,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    let retries = 0

    while (retries < this.MAX_RETRIES) {
      try {
        const item = await this.inventoryRepository.findBySku(sku, tx)
        if (!item) {
          throw new HttpException(
            `Inventory item not found for SKU: ${sku}`,
            HttpStatus.NOT_FOUND
          )
        }

        mutate(item)
        await this.inventoryRepository.save(item, tx)
        return
      } catch (error) {
        if (error instanceof ConcurrencyError && !tx) {
          retries++
          if (retries >= this.MAX_RETRIES) {
            throw new HttpException(
              `Failed to ${actionLabel} due to concurrent modifications`,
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
