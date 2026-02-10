import {
  createParamDecorator,
  ExecutionContext,
  BadRequestException
} from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { ClassConstructor } from 'class-transformer'
import { validateSync } from 'class-validator'

import { CustomRequest } from '~/types/custom-request'

function deepClean(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) return obj
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, deepClean(v)])
  )
}
export const CustomQuery = createParamDecorator(
  <T extends object>(dto: ClassConstructor<T>, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest()
    const value = request.customQuery || {}
    const instance = plainToInstance(dto, value)
    const errors = validateSync(instance, {
      whitelist: true,
      forbidNonWhitelisted: true
    })
    if (errors.length > 0) {
      throw new BadRequestException(errors)
    }

    return deepClean(instance) as T
  }
)
