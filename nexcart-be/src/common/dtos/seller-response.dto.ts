import { Expose, Type } from 'class-transformer'

import { UserResponseDto } from './user-response.dto'

export class SellerMinimalResponseDto {
  @Expose()
  seller_id: string

  @Expose()
  name: string | null

  @Expose()
  cover_photo: string | null

  @Expose()
  foundedDate: Date | null

  @Expose()
  description: string | null

  @Expose()
  facebook_link: string | null

  @Expose()
  instagram_link: string | null

  @Expose()
  twitter_link: string | null
}

export class SellerResponseDto extends SellerMinimalResponseDto {
  @Expose()
  @Type(() => UserResponseDto)
  user: UserResponseDto
}
