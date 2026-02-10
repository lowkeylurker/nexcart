import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger
} from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name)

  constructor() {
    super({
      log: [
        // { level: 'query', emit: 'stdout' }, // ✅ bắt buộc phải có dòng này
        { level: 'info', emit: 'stdout' },
        { level: 'warn', emit: 'stdout' },
        { level: 'error', emit: 'stdout' }
      ]
    })
  }

  async onModuleInit() {
    await this.$connect()

    // 👇 Đăng ký middleware để log query
    this.$use(async (params, next) => {
      const before = Date.now()
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const result = await next(params)
      const after = Date.now()

      this.logger.debug(`📦 Query: ${params.model}.${params.action}`)
      this.logger.debug(`⏱ Duration: ${after - before}ms`)

      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return result
    })
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
