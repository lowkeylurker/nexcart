import { ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength
} from 'class-validator'

export class UpdateProductRequestDto {
  @ApiPropertyOptional()
  @IsString()
  @MinLength(3)
  @IsOptional()
  name?: string

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  slug?: string

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  description?: string

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  thumbnailUrl?: string

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  categoryId?: number

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  brandId?: number

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  defaultVariantPrice?: number

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  defaultVariantDiscount?: number
}
