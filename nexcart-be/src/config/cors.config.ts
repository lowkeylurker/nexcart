import { HttpException, HttpStatus } from '@nestjs/common'
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface'

export const corsOptions: CorsOptions = {
  origin: function (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) {
    const mode = process.env.NODE_ENV
    const whitelist = (process.env.WHITELIST_DOMAINS ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)

    if (!origin || mode === 'development' || mode === 'dev') {
      return callback(null, true)
    }

    if (whitelist.includes(origin)) {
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
