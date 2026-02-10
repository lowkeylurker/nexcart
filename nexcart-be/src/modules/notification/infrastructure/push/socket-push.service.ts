import { Injectable } from '@nestjs/common'

import { IPushService } from '../../domain/interfaces/push-service.interface'
import { NotificationGateway } from '../gateways/notification.gateway'

@Injectable()
export class SocketPushService implements IPushService {
  constructor(private readonly gateway: NotificationGateway) {}

  async send(userId: string, payload: unknown): Promise<void> {
    this.gateway.emitToUser(userId, payload)
  }
}
