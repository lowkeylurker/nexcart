import { Expose, Type } from 'class-transformer'

import { OptionValueResponseDto } from './option-value-response.dto'

export class ProductVariantOptionValueResponseDto {
  @Expose()
  @Type(() => OptionValueResponseDto)
  option_value: OptionValueResponseDto
}
