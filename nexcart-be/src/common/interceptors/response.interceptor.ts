import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler
} from '@nestjs/common'
import { Request, Response } from 'express'
import { Observable, map } from 'rxjs'

import { ApiResponse } from '../interfaces/api-response.interface'

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<{ message: string; data: T }, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<{ message: string; data: T }>
  ): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest<Request>()
    const response = context.switchToHttp().getResponse<Response>()
    return next.handle().pipe(
      map((data) => {
        return {
          status: response.statusCode,
          message: data?.message ?? null,
          data: data?.data,
          timestamp: new Date().toISOString(),
          path: request.url
        }
      })
    )
  }
}
