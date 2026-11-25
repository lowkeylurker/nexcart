import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common'

import {
  AdjustStockDto,
  ConfirmSaleDto,
  CreateInventoryItemDto,
  ReleaseStockDto,
  ReserveStockDto
} from './application/dtos/inventory.dto'
import { InventoryService } from './inventory.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Public()
  @Get(':sku')
  async getInventory(@Param('sku') sku: string) {
    return this.inventoryService.getInventory(sku)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createInventoryItem(@Body() dto: CreateInventoryItemDto) {
    return this.inventoryService.createInventoryItem({
      productId: dto.productId,
      sku: dto.sku,
      initialQuantity: dto.initialQuantity,
      location: dto.location
    })
  }

  @Put(':sku/adjust')
  @Roles(Role.ADMIN)
  async adjustStock(@Param('sku') sku: string, @Body() dto: AdjustStockDto) {
    await this.inventoryService.adjustStock(sku, dto.delta, dto.reason)
    return { message: 'Stock adjusted successfully' }
  }

  @Post('reserve')
  @Roles(Role.ADMIN)
  async reserveStock(@Body() dto: ReserveStockDto) {
    await this.inventoryService.reserveStock(dto.sku, dto.amount, dto.reason)
    return { message: 'Stock reserved successfully' }
  }

  @Post('release')
  @Roles(Role.ADMIN)
  async releaseStock(@Body() dto: ReleaseStockDto) {
    await this.inventoryService.releaseStock(dto.sku, dto.amount, dto.reason)
    return { message: 'Stock released successfully' }
  }

  @Post('confirm-sale')
  @Roles(Role.ADMIN)
  async confirmSale(@Body() dto: ConfirmSaleDto) {
    await this.inventoryService.confirmSale(dto.sku, dto.amount, dto.reason)
    return { message: 'Sale confirmed successfully' }
  }
}
