import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString
} from 'class-validator'

export class CreateAddressDto {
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

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean
}
