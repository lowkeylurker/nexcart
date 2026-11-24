import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { PlaceOrderCommand } from './application/commands/place-order.command'
import { PlaceOrderDto } from './application/dtos/sales.dto'
import { GetOrderQuery } from './application/queries/get-order.query'
import { ListUserOrdersQuery } from './application/queries/list-user-orders.query'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

@Controller('orders')
export class OrderController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Post('place')
  async placeOrder(
    @Body() dto: PlaceOrderDto,
    @User() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    const command = new PlaceOrderCommand(
      requireClerkId(user),
      dto.cartId,
      idempotencyKey || dto.idempotencyKey,
      dto.buyerAddressId,
      dto.shippingMethod,
      dto.shippingFee,
      dto.note
    )

    return this.commandBus.execute(command)
  }

  @Get('user/me')
  async getMyOrders(@User() user: AuthenticatedUser) {
    const query = new ListUserOrdersQuery(requireClerkId(user))
    return this.queryBus.execute(query)
  }

  @Get(':orderNumber')
  async getOrder(@Param('orderNumber') orderNumber: string) {
    const query = new GetOrderQuery(undefined, orderNumber)
    return this.queryBus.execute(query)
  }
}
