import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor
} from '@nestjs/common'
import { Request, Response } from 'express'
import { Observable, map } from 'rxjs'

import { ApiResponse } from '../interfaces/api-response.interface'

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T> | undefined>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>
  ): Observable<ApiResponse<T> | undefined> {
    const request = context.switchToHttp().getRequest<Request>()
    const response = context.switchToHttp().getResponse<Response>()

    return next.handle().pipe(
      map((payload) => {
        if (
          response.statusCode === HttpStatus.NO_CONTENT ||
          payload === undefined
        ) {
          return undefined
        }

        const isRecord =
          typeof payload === 'object' &&
          payload !== null &&
          !Array.isArray(payload)
        const record = isRecord ? (payload as Record<string, unknown>) : null

        const hasEnvelopeData = record !== null && 'data' in record
        const hasMessageOnly =
          record !== null &&
          typeof record.message === 'string' &&
          !hasEnvelopeData &&
          Object.keys(record).every(
            (key) => key === 'message' || key === 'success'
          )

        const message =
          record && typeof record.message === 'string' ? record.message : null
        const data = hasEnvelopeData
          ? (record.data as T)
          : hasMessageOnly
            ? (undefined as T)
            : payload

        return {
          status: response.statusCode,
          message,
          data,
          timestamp: new Date().toISOString(),
          path: request.url
        }
      })
    )
  }
}
