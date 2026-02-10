import { Expose } from 'class-transformer'

export class OptionResponseDto {
  @Expose()
  id: number

  @Expose()
  name: string
}
