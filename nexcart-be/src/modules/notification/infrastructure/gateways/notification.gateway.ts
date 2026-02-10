import { Logger, UseGuards } from '@nestjs/common'
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets'
import { Server } from 'socket.io'

import { corsOptions } from '~/config/cors.config'
import { WsAuthGuard } from '~/common/guards/ws-auth.guard'
import { AuthenticatedSocket } from '~/common/interfaces/socket.interface'

@UseGuards(WsAuthGuard)
@WebSocketGateway({
  cors: corsOptions,
  namespace: '/notifications',
  transports: ['websocket']
})
export class NotificationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationGateway.name)

  @WebSocketServer()
  server: Server

  afterInit() {
    this.logger.log('Notification gateway initialized')
  }

  async handleConnection(client: AuthenticatedSocket) {
    const userId = client.data.user.sub
    client.join(`user-${userId}`)
    this.logger.log(`Client connected: ${client.id} joined user-${userId}`)
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`)
  }

  emitToUser(userId: string, payload: unknown) {
    this.server.to(`user-${userId}`).emit('server:new_notification', payload)
  }
}
