import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Injectable,
  Logger
} from '@nestjs/common'
import { Request, Response } from 'express'

import { ApiErrorResponse } from '../interfaces/api-response.interface'

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionsFilter')

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR

    // const message =
    //   exception instanceof HttpException
    //     ? exception.getResponse()
    //     : 'Internal server error'

    const rawMessage =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error'
    let message: string = ''

    if (typeof rawMessage === 'string') {
      message = rawMessage
    } else if (Array.isArray((rawMessage as Record<string, any>)?.message)) {
      message = ((rawMessage as Record<string, any>).message as []).join(', ')
    } else if (
      typeof (rawMessage as Record<string, any>)?.message === 'string'
    ) {
      message = (rawMessage as Record<string, any>).message as string
    } else {
      message = 'Internal server error'
    }

    const errorResponse: ApiErrorResponse = {
      status: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      stack: ''
    }

    if (
      process.env.NODE_ENV !== 'production' &&
      exception instanceof Error &&
      exception.stack
    ) {
      errorResponse.stack = exception.stack
    }

    this.logger.error(message, errorResponse.stack)

    response.status(status).json(errorResponse)
  }
}
