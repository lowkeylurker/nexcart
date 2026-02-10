import { SetMetadata } from '@nestjs/common'
import { ClassConstructor } from 'class-transformer'

export const DtoResponse = (dto: ClassConstructor<any>) =>
  SetMetadata('dto', dto)
