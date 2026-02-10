import { NestMiddleware } from '@nestjs/common'
import { NextFunction, Response } from 'express'
import qs from 'qs'

import { CustomRequest } from '~/types/custom-request'

export class ParseQueryMiddleware implements NestMiddleware {
  use(req: CustomRequest, res: Response, next: NextFunction) {
    if (req.url.includes('?')) {
      const [, rawQuery] = req.url.split('?')
      const parsed = qs.parse(rawQuery, { plainObjects: true })

      req.customQuery = parsed
    }
    next()
  }
}
