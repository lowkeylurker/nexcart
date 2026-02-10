import { Expose, Type } from 'class-transformer'

import { ShopResponseDto } from './shop-response.dto'

export class ShopProductVariantResponseDto {
  @Expose()
  @Type(() => ShopResponseDto)
  shop: ShopResponseDto

  @Expose()
  stock_quantity: number

  @Expose()
  sold_quantity: number
}
