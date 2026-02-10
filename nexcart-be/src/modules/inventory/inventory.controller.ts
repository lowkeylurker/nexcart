import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { AdjustStockCommand } from './application/commands/adjust-stock.command'
import { ConfirmSaleCommand } from './application/commands/confirm-sale.command'
import { CreateInventoryItemCommand } from './application/commands/create-inventory-item.command'
import { ReleaseStockCommand } from './application/commands/release-stock.command'
import { ReserveStockCommand } from './application/commands/reserve-stock.command'
import {
  AdjustStockDto,
  ReserveStockDto,
  ReleaseStockDto,
  ConfirmSaleDto,
  CreateInventoryItemDto
} from './application/dtos/inventory.dto'
import { GetInventoryQuery } from './application/queries/get-inventory.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { RolesGuard } from '~/common/guards/roles.guard'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Get(':sku')
  async getInventory(@Param('sku') sku: string) {
    const query = new GetInventoryQuery(sku)
    return this.queryBus.execute(query)
  }

  @Post()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async createInventoryItem(@Body() dto: CreateInventoryItemDto) {
    const command = new CreateInventoryItemCommand(
      dto.productId,
      dto.sku,
      dto.initialQuantity,
      dto.location
    )
    return this.commandBus.execute(command)
  }

  @Put(':sku/adjust')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async adjustStock(@Param('sku') sku: string, @Body() dto: AdjustStockDto) {
    const command = new AdjustStockCommand(sku, dto.delta, dto.reason)
    await this.commandBus.execute(command)
    return { message: 'Stock adjusted successfully' }
  }

  @Post('reserve')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async reserveStock(@Body() dto: ReserveStockDto) {
    const command = new ReserveStockCommand(dto.sku, dto.amount, dto.reason)
    await this.commandBus.execute(command)
    return { message: 'Stock reserved successfully' }
  }

  @Post('release')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async releaseStock(@Body() dto: ReleaseStockDto) {
    const command = new ReleaseStockCommand(dto.sku, dto.amount, dto.reason)
    await this.commandBus.execute(command)
    return { message: 'Stock released successfully' }
  }

  @Post('confirm-sale')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async confirmSale(@Body() dto: ConfirmSaleDto) {
    const command = new ConfirmSaleCommand(dto.sku, dto.amount, dto.reason)
    await this.commandBus.execute(command)
    return { message: 'Sale confirmed successfully' }
  }
}
