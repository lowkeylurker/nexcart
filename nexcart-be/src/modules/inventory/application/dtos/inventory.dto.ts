import {
  IsString,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  Min
} from 'class-validator'

export class AdjustStockDto {
  @IsNumber()
  delta: number

  @IsString()
  @IsNotEmpty()
  reason: string
}

export class ReserveStockDto {
  @IsString()
  @IsNotEmpty()
  sku: string

  @IsNumber()
  @Min(1)
  amount: number

  @IsString()
  @IsOptional()
  reason?: string
}

export class ReleaseStockDto {
  @IsString()
  @IsNotEmpty()
  sku: string

  @IsNumber()
  @Min(1)
  amount: number

  @IsString()
  @IsOptional()
  reason?: string
}

export class ConfirmSaleDto {
  @IsString()
  @IsNotEmpty()
  sku: string

  @IsNumber()
  @Min(1)
  amount: number

  @IsString()
  @IsOptional()
  reason?: string
}

export class CreateInventoryItemDto {
  @IsString()
  @IsNotEmpty()
  productId: string

  @IsString()
  @IsNotEmpty()
  sku: string

  @IsNumber()
  @Min(0)
  @IsOptional()
  initialQuantity?: number

  @IsString()
  @IsOptional()
  location?: string
}
