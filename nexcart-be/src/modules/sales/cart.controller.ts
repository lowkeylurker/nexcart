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

import { AddToCartDto, UpdateCartItemDto } from './application/dtos/sales.dto'
import { CartService } from './cart.service'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@Req() req: any, @User() user: AuthenticatedUser) {
    const userId = requireClerkId(user)
    const sessionId = req.session?.id
    return this.cartService.getCart(userId, sessionId)
  }

  @Post('items')
  async addToCart(
    @Body() dto: AddToCartDto,
    @Req() req: any,
    @User() user: AuthenticatedUser
  ) {
    const userId = requireClerkId(user)
    const sessionId = req.session?.id || crypto.randomUUID()

    return this.cartService.addToCart({
      userId,
      sessionId,
      productId: dto.productId,
      sku: dto.sku,
      quantity: dto.quantity
    })
  }

  @Put(':cartId/items/:sku')
  async updateCartItem(
    @Param('cartId') cartId: string,
    @Param('sku') sku: string,
    @Body() dto: UpdateCartItemDto,
    @User() user: AuthenticatedUser
  ) {
    await this.cartService.updateCartItem(
      cartId,
      sku,
      dto.quantity,
      requireClerkId(user)
    )
    return { message: 'Cart item updated successfully' }
  }

  @Delete(':cartId/items/:sku')
  async removeFromCart(
    @Param('cartId') cartId: string,
    @Param('sku') sku: string,
    @User() user: AuthenticatedUser
  ) {
    await this.cartService.removeFromCart(cartId, sku, requireClerkId(user))
    return { message: 'Item removed from cart successfully' }
  }
}
