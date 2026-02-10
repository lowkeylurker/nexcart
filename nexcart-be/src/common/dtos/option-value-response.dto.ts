import { Expose, Type } from 'class-transformer'

import { OptionResponseDto } from './option-response.dto'

export class OptionValueResponseDto {
  @Expose()
  id: number

  @Expose()
  value: string

  @Expose()
  @Type(() => OptionResponseDto)
  option: OptionResponseDto
}
