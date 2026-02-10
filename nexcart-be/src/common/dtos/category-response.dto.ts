import { Expose } from 'class-transformer'

export class CategoryResponseDto {
  @Expose()
  id: number

  @Expose()
  name: string

  @Expose()
  slug: string

  @Expose()
  is_leaf: boolean

  @Expose()
  description: string | null

  @Expose()
  thumbnail_url: string | null

  @Expose()
  parent_id: number | null

  @Expose()
  children?: CategoryResponseDto[]
}
