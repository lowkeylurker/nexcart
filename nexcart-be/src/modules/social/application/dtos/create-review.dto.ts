import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min
} from 'class-validator'

export class CreateReviewDto {
  @IsInt()
  @IsNotEmpty()
  productId: number

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number

  @IsString()
  @IsOptional()
  content?: string
}
