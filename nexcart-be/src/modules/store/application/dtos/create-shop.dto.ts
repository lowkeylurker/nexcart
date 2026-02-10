import { IsNotEmpty, IsNumber, IsString } from 'class-validator'

export class CreateShopDto {
  @IsString()
  @IsNotEmpty()
  phone: string

  @IsString()
  @IsNotEmpty()
  address: string

  @IsNumber()
  provinceId: number

  @IsNumber()
  districtId: number

  @IsString()
  @IsNotEmpty()
  wardCode: string
}
