import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { ShippingMethod } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested
} from 'class-validator'

export class AddToCartDto {
  @ApiProperty({ example: 'prod_123456' })
  @IsString()
  @IsNotEmpty()
  productId: string

  @ApiProperty({ example: 'IPHONE-15-PRO-128' })
  @IsString()
  @IsNotEmpty()
  sku: string

  @ApiProperty({ example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  quantity: number
}

export class UpdateCartItemDto {
  @ApiProperty({ example: 3, minimum: 0 })
  @IsNumber()
  @Min(0)
  quantity: number
}

export class DirectOrderItemDto {
  @ApiProperty({ example: 'YNX-100ZZ-4U' })
  @IsString()
  @IsNotEmpty()
  sku: string

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number
}

export class PlaceOrderDto {
  @ApiPropertyOptional({ example: '1' })
  @IsString()
  @IsOptional()
  cartId?: string

  @ApiPropertyOptional({ example: ['YNX-100ZZ-4U'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  selectedSkus?: string[]

  @ApiPropertyOptional({ type: [DirectOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DirectOrderItemDto)
  @IsOptional()
  directItems?: DirectOrderItemDto[]

  @ApiPropertyOptional({ example: 'order_idempotency_key_123' })
  @IsString()
  @IsOptional()
  idempotencyKey?: string

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  buyerAddressId?: number

  @ApiPropertyOptional({ enum: ShippingMethod, example: ShippingMethod.GHN })
  @IsEnum(ShippingMethod)
  @IsOptional()
  shippingMethod?: ShippingMethod

  @ApiPropertyOptional({ example: 30000 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  shippingFee?: number

  @ApiPropertyOptional({ example: 'Deliver during office hours' })
  @IsString()
  @IsOptional()
  note?: string
}
