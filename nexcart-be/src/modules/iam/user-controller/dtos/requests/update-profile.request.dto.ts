import { IsOptional, IsString, IsNumber } from 'class-validator'

export class UpdateProfileRequestDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  phone?: string

  @IsOptional()
  @IsString()
  avatar?: string

  @IsOptional()
  @IsNumber()
  default_buyer_address_id?: number
}
