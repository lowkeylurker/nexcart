import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { ShippingMethod } from '@prisma/client'
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min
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

export class PlaceOrderDto {
  @ApiProperty({ example: '1' })
  @IsString()
  @IsNotEmpty()
  cartId: string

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
