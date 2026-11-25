import { Logger, UseGuards } from '@nestjs/common'
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets'
import { Server } from 'socket.io'

import {
  authenticateSocketClient,
  WsAuthGuard
} from '~/common/guards/ws-auth.guard'
import { AuthenticatedSocket } from '~/common/interfaces/socket.interface'
import { corsOptions } from '~/config/cors.config'
import { ClerkIdentityService } from '~/modules/iam/infrastructure/services/clerk-identity.service'

@UseGuards(WsAuthGuard)
@WebSocketGateway({
  cors: corsOptions,
  namespace: '/notifications',
  transports: ['websocket', 'polling']
})
export class NotificationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationGateway.name)

  @WebSocketServer()
  server: Server

  constructor(private readonly clerkIdentityService: ClerkIdentityService) {}

  afterInit() {
    this.logger.log('Notification gateway initialized')
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      await authenticateSocketClient(this.clerkIdentityService, client)
      const userId = client.data.user?.sub
      if (!userId) {
        client.disconnect()
        return
      }
      await client.join(`user-${userId}`)
      this.logger.log(`Client connected: ${client.id} joined user-${userId}`)
    } catch {
      this.logger.warn(`Unauthorized notification socket ${client.id}`)
      client.disconnect()
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`)
  }

  emitToUser(userId: string, payload: unknown) {
    this.server.to(`user-${userId}`).emit('server:new_notification', payload)
  }
}
