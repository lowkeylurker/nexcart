import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { AddToCartCommand } from './application/commands/add-to-cart.command'
import { RemoveFromCartCommand } from './application/commands/remove-from-cart.command'
import { UpdateCartItemCommand } from './application/commands/update-cart-item.command'
import { AddToCartDto, UpdateCartItemDto } from './application/dtos/sales.dto'
import { GetCartQuery } from './application/queries/get-cart.query'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

@Controller('cart')
export class CartController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Get()
  async getCart(@Req() req: any, @User() user: AuthenticatedUser) {
    const userId = requireClerkId(user)
    const sessionId = req.session?.id

    const query = new GetCartQuery(userId, sessionId)
    return this.queryBus.execute(query)
  }

  @Post('items')
  async addToCart(
    @Body() dto: AddToCartDto,
    @Req() req: any,
    @User() user: AuthenticatedUser
  ) {
    const userId = requireClerkId(user)
    const sessionId = req.session?.id || crypto.randomUUID()

    const command = new AddToCartCommand(
      userId,
      sessionId,
      dto.productId,
      dto.sku,
      dto.quantity
    )

    return this.commandBus.execute(command)
  }

  @Put(':cartId/items/:sku')
  async updateCartItem(
    @Param('cartId') cartId: string,
    @Param('sku') sku: string,
    @Body() dto: UpdateCartItemDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new UpdateCartItemCommand(
      cartId,
      sku,
      dto.quantity,
      requireClerkId(user)
    )
    await this.commandBus.execute(command)
    return { message: 'Cart item updated successfully' }
  }

  @Delete(':cartId/items/:sku')
  async removeFromCart(
    @Param('cartId') cartId: string,
    @Param('sku') sku: string,
    @User() user: AuthenticatedUser
  ) {
    const command = new RemoveFromCartCommand(cartId, sku, requireClerkId(user))
    await this.commandBus.execute(command)
    return { message: 'Item removed from cart successfully' }
  }
}
