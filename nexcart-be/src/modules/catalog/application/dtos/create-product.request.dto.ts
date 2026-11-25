import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested
} from 'class-validator'

class CreateProductVariantDto {
  @ApiProperty({ example: 'IPHONE-15-PRO-128' })
  @IsString()
  @IsNotEmpty()
  sku: string

  @ApiProperty({ example: '128GB Space Black' })
  @IsString()
  @IsNotEmpty()
  name: string

  @ApiProperty({ example: { color: 'black', storage: '128GB' } })
  @IsObject()
  @IsOptional()
  attributes?: Record<string, string>

  @ApiPropertyOptional({ example: 999 })
  @IsNumber()
  @IsOptional()
  priceOverride: number | null

  @ApiProperty({ example: 0, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  discount: number

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  @IsString()
  @IsNotEmpty()
  imageUrl: string

  @ApiProperty({ example: 0.2, minimum: 0.01 })
  @IsNumber()
  @IsPositive()
  weight: number

  @ApiProperty({ example: 15, minimum: 0 })
  @IsNumber()
  @Min(0)
  length: number

  @ApiProperty({ example: 7, minimum: 0 })
  @IsNumber()
  @Min(0)
  width: number

  @ApiProperty({ example: 0.8, minimum: 0 })
  @IsNumber()
  @Min(0)
  height: number

  @ApiPropertyOptional({ example: 10, minimum: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  initialStock?: number
}

export class CreateProductRequestDto {
  @ApiProperty({ example: 'iPhone 15 Pro', minLength: 3 })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string

  @ApiProperty({ example: 'iphone-15-pro' })
  @IsString()
  @IsNotEmpty()
  slug: string

  @ApiProperty({ example: 'Latest iPhone with A17 Pro chip' })
  @IsString()
  @IsNotEmpty()
  description: string

  @ApiProperty({ example: 999, minimum: 0 })
  @IsNumber()
  @Min(0)
  price: number

  @ApiProperty({
    example: ['https://example.com/img1.jpg', 'https://example.com/img2.jpg'],
    type: [String]
  })
  @IsArray()
  @IsString({ each: true })
  images: string[]

  @ApiProperty({ example: 1 })
  @IsNumber()
  categoryId: number

  @ApiProperty({ example: 1 })
  @IsNumber()
  brandId: number

  @ApiProperty({ example: 'https://example.com/thumb.jpg' })
  @IsString()
  @IsNotEmpty()
  thumbnailUrl: string

  @ApiProperty({ example: 'IPHONE-15-PRO' })
  @IsString()
  @IsNotEmpty()
  sku: string

  @ApiProperty({ type: [CreateProductVariantDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants: CreateProductVariantDto[]
}
