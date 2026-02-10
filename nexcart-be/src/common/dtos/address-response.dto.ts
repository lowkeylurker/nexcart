import { Expose } from 'class-transformer'

export class AddressResponseDto {
  @Expose()
  id: number

  @Expose()
  province_id: number

  @Expose()
  district_id: number

  @Expose()
  ward_code: string

  @Expose()
  address: string

  @Expose()
  is_default: boolean
}
