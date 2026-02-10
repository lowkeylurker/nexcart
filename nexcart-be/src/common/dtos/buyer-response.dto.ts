import { Expose, Type } from 'class-transformer'

import { AddressResponseDto } from './address-response.dto'
import { UserResponseDto } from './user-response.dto'

export class BuyerMinimalResponseDto {
  @Expose()
  buyer_id: string

  @Expose()
  @Type(() => AddressResponseDto)
  addresses: AddressResponseDto[]
}

export class BuyerResponseDto extends BuyerMinimalResponseDto {
  @Expose()
  @Type(() => UserResponseDto)
  user: UserResponseDto
}
