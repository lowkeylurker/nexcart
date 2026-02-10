import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'

import { GetInventoryQuery } from './get-inventory.query'
import { IInventoryRepository } from '../../domain/ports/i-inventory.repository'

export interface InventoryDto {
  id: string
  productId: string
  sku: string
  quantity: number
  reserved: number
  available: number
  location: string | null
}

@Injectable()
@QueryHandler(GetInventoryQuery)
export class GetInventoryHandler
  implements IQueryHandler<GetInventoryQuery, InventoryDto>
{
  constructor(
    @Inject('IInventoryRepository')
    private readonly inventoryRepository: IInventoryRepository
  ) {}

  async execute(query: GetInventoryQuery): Promise<InventoryDto> {
    const item = await this.inventoryRepository.findBySku(query.sku)
    if (!item) {
      throw new HttpException(
        `Inventory not found for SKU: ${query.sku}`,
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
}
