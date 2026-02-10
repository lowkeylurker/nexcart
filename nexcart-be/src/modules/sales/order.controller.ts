import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Headers
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { User } from '@/common/decorators/user.decorator'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

import { PlaceOrderCommand } from './application/commands/place-order.command'
import { GetOrderQuery } from './application/queries/get-order.query'
import { ListUserOrdersQuery } from './application/queries/list-user-orders.query'
import { PlaceOrderDto } from './application/dtos/sales.dto'

interface JwtPayload {
  sub: string
  email: string
  role: string
}

@Controller('orders')
export class OrderController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Post('place')
  @UseGuards(ClerkAuthGuard)
  async placeOrder(
    @Body() dto: PlaceOrderDto,
    @User() user: JwtPayload,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    const command = new PlaceOrderCommand(
      user.sub,
      dto.cartId,
      idempotencyKey || dto.idempotencyKey
    )

    return this.commandBus.execute(command)
  }

  @Get('user/me')
  @UseGuards(ClerkAuthGuard)
  async getMyOrders(@User() user: JwtPayload) {
    const query = new ListUserOrdersQuery(user.sub)
    return this.queryBus.execute(query)
  }

  @Get(':orderNumber')
  @UseGuards(ClerkAuthGuard)
  async getOrder(@Param('orderNumber') orderNumber: string) {
    const query = new GetOrderQuery(undefined, orderNumber)
    return this.queryBus.execute(query)
  }
}
