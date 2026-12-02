import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query
} from '@nestjs/common'
import { OrderStatus } from '@prisma/client'
import { IsEnum } from 'class-validator'

import { PlaceOrderDto } from './application/dtos/sales.dto'
import { OrderService } from './order.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus
}

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('place')
  @Roles(Role.BUYER)
  async placeOrder(
    @Body() dto: PlaceOrderDto,
    @User() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    const bodyKey = dto.idempotencyKey
    if (
      idempotencyKey != null &&
      bodyKey != null &&
      idempotencyKey !== bodyKey
    ) {
      throw new BadRequestException('Checkout idempotency keys do not match')
    }
    return this.orderService.placeOrder({
      userId: requireClerkId(user),
      cartId: dto.cartId,
      selectedSkus: dto.selectedSkus,
      directItems: dto.directItems,
      idempotencyKey: idempotencyKey ?? bodyKey ?? undefined,
      buyerAddressId: dto.buyerAddressId,
      shippingMethod: dto.shippingMethod,
      shippingFee: dto.shippingFee,
      note: dto.note
    })
  }

  @Get('admin/stats')
  @Roles(Role.ADMIN)
  async getAdminStats() {
    return this.orderService.getAdminStats()
  }

  @Get('admin')
  @Roles(Role.ADMIN)
  async listAdminOrders(
    @Query('status') status?: OrderStatus,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    return this.orderService.listAdminOrders({
      status,
      search,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined
    })
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  async updateOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto
  ) {
    return this.orderService.updateOrderStatus(id, dto.status)
  }

  @Get('user/me')
  async getMyOrders(@User() user: AuthenticatedUser) {
    return this.orderService.listUserOrders(requireClerkId(user))
  }

  @Get(':orderNumber')
  async getOrder(
    @Param('orderNumber') orderNumber: string,
    @User() user: AuthenticatedUser
  ) {
    return this.orderService.getOrder(
      undefined,
      orderNumber,
      user.buyerId ?? undefined,
      user.role
    )
  }
}
