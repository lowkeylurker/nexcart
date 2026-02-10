import { Expose } from 'class-transformer'

export class ReviewResponseDto {
  @Expose()
  product_variant_id: number

  @Expose()
  buyer_id: number

  @Expose()
  rating: number

  @Expose()
  content: string
}
