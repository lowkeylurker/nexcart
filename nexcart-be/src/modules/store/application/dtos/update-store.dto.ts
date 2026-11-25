import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class UpdateStoreDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsString()
  @IsOptional()
  description?: string

  @IsString()
  @IsOptional()
  logoUrl?: string

  @IsString()
  @IsNotEmpty()
  phone: string

  @IsString()
  @IsNotEmpty()
  address: string

  @IsInt()
  provinceId: number

  @IsInt()
  districtId: number

  @IsString()
  @IsNotEmpty()
  wardCode: string
}
