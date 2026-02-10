import { Injectable, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Queue } from 'bullmq'

import { NOTIFICATION_QUEUE_NAME } from '../../notification.constants'
import { CreateNotificationDto } from '../../dtos/requests/create-notification.dto'

@Injectable()
export class NotificationQueueService implements OnModuleDestroy {
  private readonly queue: Queue<CreateNotificationDto>

  constructor(private readonly configService: ConfigService) {
    this.queue = new Queue(NOTIFICATION_QUEUE_NAME, {
      connection: this.getRedisConnection()
    })
  }

  async add(jobName: string, data: CreateNotificationDto) {
    return this.queue.add(jobName, data, {
      removeOnComplete: true,
      removeOnFail: true
    })
  }

  private getRedisConnection() {
    return {
      host: this.configService.get<string>('REDIS_HOST'),
      port: this.configService.get<number>('REDIS_PORT'),
      password: this.configService.get<string | undefined>('REDIS_PASSWORD')
    }
  }

  async onModuleDestroy() {
    await this.queue.close()
  }
}
