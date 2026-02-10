/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { type Job, Worker } from 'bullmq'

import {
  EMAIL_SERVICE_TOKEN,
  IEmailService
} from '../../domain/interfaces/email-service.interface'
import {
  IPushService,
  PUSH_SERVICE_TOKEN
} from '../../domain/interfaces/push-service.interface'
import { NotificationAggregate } from '../../domain/notification.aggregate'
import { CreateNotificationDto } from '../../dtos/requests/create-notification.dto'
import { NOTIFICATION_QUEUE_NAME } from '../../notification.constants'
import { PrismaNotificationRepository } from '../persistence/prisma-notification.repository'

@Injectable()
export class NotificationProcessor implements OnModuleInit, OnModuleDestroy {
  private worker: Worker<CreateNotificationDto> | null = null

  constructor(
    private readonly configService: ConfigService,
    private readonly notificationRepository: PrismaNotificationRepository,
    @Inject(EMAIL_SERVICE_TOKEN) private readonly emailService: IEmailService,
    @Inject(PUSH_SERVICE_TOKEN) private readonly pushService: IPushService
  ) {}

  onModuleInit() {
    this.worker = new Worker<CreateNotificationDto>(
      NOTIFICATION_QUEUE_NAME,
      async (job: Job<CreateNotificationDto>) => {
        const persisted = await this.notificationRepository.create({
          user: { connect: { id: job.data.userId } },
          type: job.data.type,
          title: job.data.title,
          message: job.data.message,
          data: (job.data.data as any) ?? undefined,
          isRead: false
        })

        const aggregate = NotificationAggregate.hydrate(persisted)
        await this.pushService.send(persisted.userId, persisted)
        await this.emailService.send(
          persisted.userId,
          persisted.title,
          persisted.message,
          job.data.data
        )

        return aggregate.getIsRead()
      },
      {
        connection: this.getRedisConnection()
      }
    )
  }

  private getRedisConnection() {
    return {
      host: this.configService.get<string>('REDIS_HOST'),
      port: this.configService.get<number>('REDIS_PORT'),
      password: this.configService.get<string | undefined>('REDIS_PASSWORD')
    }
  }

  async onModuleDestroy() {
    if (this.worker) {
      await this.worker.close()
    }
  }
}
