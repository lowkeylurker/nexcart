import { ShopStatus } from '@prisma/client'
import { Expose, Type } from 'class-transformer'

import { AddressResponseDto } from './address-response.dto'

export class ShopResponseDto {
  @Expose()
  id: number

  @Expose()
  phone: string

  @Expose()
  status: ShopStatus

  @Expose()
  @Type(() => AddressResponseDto)
  address: AddressResponseDto | null
}
