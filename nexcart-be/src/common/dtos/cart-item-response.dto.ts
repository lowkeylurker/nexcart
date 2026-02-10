import { Expose, Type } from 'class-transformer'

import { CartProductVariantResponseDto } from './product-variant-response.dto'

export class CartItemResponseDto {
  @Expose()
  @Type(() => CartProductVariantResponseDto)
  product_variant: CartProductVariantResponseDto

  @Expose()
  quantity: number
}
