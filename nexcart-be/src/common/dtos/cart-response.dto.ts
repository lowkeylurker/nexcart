import { Expose, Type } from 'class-transformer'

import { CartItemResponseDto } from './cart-item-response.dto'

export class CartResponseDto {
  @Expose()
  id: number

  @Expose()
  @Type(() => CartItemResponseDto)
  cart_items: CartItemResponseDto[]
}
