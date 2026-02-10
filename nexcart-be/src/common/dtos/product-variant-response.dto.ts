import { Expose } from 'class-transformer'

import { CartProductResponseDto } from './product-response.dto'
import { ProductVariantOptionValueResponseDto } from './product-variant-option-value-response.dto'
import { ShopProductVariantResponseDto } from './shop-product-variant-response.dto'

export class ProductVariantMinimalResponseDto {
  @Expose()
  id: number

  @Expose()
  sku: string

  @Expose()
  name: string

  @Expose()
  discount: number

  @Expose()
  price: number

  @Expose()
  weight: number

  @Expose()
  length: number

  @Expose()
  width: number

  @Expose()
  height: number

  @Expose()
  image_url: string
}

export class ProductVariantResponseDto extends ProductVariantMinimalResponseDto {
  shop_product_variants: ShopProductVariantResponseDto[]
  product_variant_option_values: ProductVariantOptionValueResponseDto[]
}

export class CartProductVariantResponseDto extends ProductVariantResponseDto {
  product: CartProductResponseDto
}
