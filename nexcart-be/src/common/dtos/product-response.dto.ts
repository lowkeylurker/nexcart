import { Expose, Type } from 'class-transformer'

import { ProductSpecificationResponseDto } from './product-specification.dto'
import { ProductVariantResponseDto } from './product-variant-response.dto'
import { ReviewResponseDto } from './review-response.dto'

import { BrandResponseDto } from '~/common/dtos/brand-response.dto'
import { CategoryResponseDto } from '~/common/dtos/category-response.dto'
import { SellerResponseDto } from '~/common/dtos/seller-response.dto'

class ProductBaseResponseDto {
  @Expose()
  id: number

  @Expose()
  sku: string

  @Expose()
  name: string

  @Expose()
  description: string

  @Expose()
  thumbnail_url: string

  @Expose()
  rating: number

  @Expose()
  sold: number

  @Expose()
  slug: string

  @Expose()
  created_at: Date

  @Expose()
  updated_at: Date
}

export class ProductListItemResponseDto extends ProductBaseResponseDto {
  @Type(() => CategoryResponseDto)
  @Expose()
  category: CategoryResponseDto

  @Type(() => SellerResponseDto)
  @Expose()
  seller: SellerResponseDto

  @Type(() => BrandResponseDto)
  @Expose()
  brand: BrandResponseDto

  @Type(() => ProductVariantResponseDto)
  @Expose()
  product_variants: ProductVariantResponseDto[]
}

export class ProductDetailResponseDto extends ProductListItemResponseDto {
  @Type(() => ProductSpecificationResponseDto)
  @Expose()
  specifications: ProductSpecificationResponseDto[]

  @Type(() => ReviewResponseDto)
  @Expose()
  reviews: ReviewResponseDto[]
}

export class CartProductResponseDto extends ProductBaseResponseDto {
  @Type(() => SellerResponseDto)
  @Expose()
  seller: SellerResponseDto
}
