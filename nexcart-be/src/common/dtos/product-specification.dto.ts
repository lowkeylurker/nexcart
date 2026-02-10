import { Expose } from 'class-transformer'

export class ProductSpecificationResponseDto {
  @Expose()
  id: number

  @Expose()
  field: string

  @Expose()
  content: string
}
