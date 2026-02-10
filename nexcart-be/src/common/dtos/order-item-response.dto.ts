import { Expose, Type } from 'class-transformer'

import { ProductVariantMinimalResponseDto } from './product-variant-response.dto'

export class OrderItemResponseDto {
  @Expose()
  @Type(() => ProductVariantMinimalResponseDto)
  product_variant: ProductVariantMinimalResponseDto

  @Expose()
  quantity: number

  @Expose()
  price_at_purchase: number
}
