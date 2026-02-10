import { Expose } from 'class-transformer'

export class BrandResponseDto {
  @Expose()
  id: number

  @Expose()
  name: string

  @Expose()
  slug: string
}
