import { HttpException, HttpStatus } from '@nestjs/common'
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface'
import { ConfigService } from '@nestjs/config'

import { EnvConfig } from './env.config'

const configService = new ConfigService<EnvConfig>()
const WHITELIST_DOMAINS = configService
  .get('WHITELIST_DOMAINS', { infer: true })
  ?.split(',')
const BUILD_MODE = configService.get('NODE_ENV', { infer: true })

export const corsOptions: CorsOptions = {
  origin: function (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) {
    if (!origin || BUILD_MODE === 'development') {
      return callback(null, true)
    }

    if (WHITELIST_DOMAINS?.includes(origin)) {
      return callback(null, true)
    }
    return callback(
      new HttpException(
        `${origin} not allowed by our CORS Policy.`,
        HttpStatus.FORBIDDEN
      )
    )
  },
  optionsSuccessStatus: 200,
  credentials: true
}
