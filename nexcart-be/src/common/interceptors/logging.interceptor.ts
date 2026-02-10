import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor
} from '@nestjs/common'
import { Observable, tap } from 'rxjs'

import { CustomRequest } from '~/types/custom-request'

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name)

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now()

    const req = context.switchToHttp().getRequest<CustomRequest>()
    const method = req.method
    const url = req.url

    this.logger.log(`➡️ ${method} ${url} - Before controller`)

    return next.handle().pipe(
      tap(() => {
        const time = Date.now() - now
        this.logger.log(`⬅️ ${method} ${url} - After controller [${time}ms]`)
        // this.logger.debug(`Response: ${JSON.stringify(data)}`)
      })
    )
  }
}
