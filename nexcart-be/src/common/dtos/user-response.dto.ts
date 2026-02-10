import { Role, UserStatus } from '@prisma/client'
import { Expose, Type } from 'class-transformer'

import { BuyerMinimalResponseDto } from './buyer-response.dto'
import { SellerMinimalResponseDto } from './seller-response.dto'

export class UserResponseDto {
  @Expose()
  user_id: string

  @Expose()
  email: string

  @Expose()
  phone: string | null

  @Expose()
  avatar: string | null

  @Expose()
  role: Role

  @Expose()
  status: UserStatus

  @Expose()
  created_at: Date

  @Expose()
  updated_at: Date

  @Expose()
  @Type(() => BuyerMinimalResponseDto)
  buyer?: BuyerMinimalResponseDto | null

  @Expose()
  @Type(() => SellerMinimalResponseDto)
  seller?: SellerMinimalResponseDto | null
}
