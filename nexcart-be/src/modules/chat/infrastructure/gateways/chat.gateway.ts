import { Logger, UseGuards } from '@nestjs/common'
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets'
import { Prisma } from '@prisma/client'
import { Server } from 'socket.io'

import { ChatDomainService } from '../../domain/services/chat-domain.service'

import {
  authenticateSocketClient,
  WsAuthGuard
} from '~/common/guards/ws-auth.guard'
import { AuthenticatedSocket } from '~/common/interfaces/socket.interface'
import { corsOptions } from '~/config/cors.config'
import { ClerkIdentityService } from '~/modules/iam/infrastructure/services/clerk-identity.service'

interface SendMessagePayload {
  conversationId: string
  content: string
  type: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
  metadata?: Prisma.InputJsonValue
}

interface TypingPayload {
  conversationId: string
  isTyping: boolean
}

@UseGuards(WsAuthGuard)
@WebSocketGateway({
  cors: corsOptions,
  namespace: '/chat',
  transports: ['websocket', 'polling']
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(ChatGateway.name)
  private onlineUsers = new Map<string, string>() // clerkId -> socketId

  @WebSocketServer()
  server: Server

  constructor(
    private readonly chatDomainService: ChatDomainService,
    private readonly clerkIdentityService: ClerkIdentityService
  ) {}

  afterInit() {
    this.logger.log('Chat gateway initialized')
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      await authenticateSocketClient(this.clerkIdentityService, client)
      const userId = client.data.user?.sub
      if (!userId) {
        client.disconnect()
        return
      }
      this.onlineUsers.set(userId, client.id)
      await client.join(`user-${userId}`)
      this.logger.log(`Client connected: ${client.id} (user: ${userId})`)
      this.server.emit('user_online', { userId })
    } catch {
      this.logger.warn(`Unauthorized chat socket ${client.id}`)
      client.disconnect()
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.data.user?.sub
    if (userId) {
      this.onlineUsers.delete(userId)
      this.server.emit('user_offline', { userId })
      this.logger.log(`Client disconnected: ${client.id} (user: ${userId})`)
    }
  }

  /**
   * Client subscribes to a conversation room
   */
  @SubscribeMessage('subscribe_conversation')
  async handleSubscribe(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    const userId = client.data.user.sub

    // Verify access
    const canAccess = await this.chatDomainService.canUserAccessConversation(
      userId,
      data.conversationId
    )

    if (!canAccess) {
      return { error: 'Access denied' }
    }

    const roomName = `conversation-${data.conversationId}`
    await client.join(roomName)
    this.logger.log(`User ${userId} joined room ${roomName}`)

    // Mark messages as read
    await this.chatDomainService.markMessagesAsRead(data.conversationId, userId)

    return { success: true, room: roomName }
  }

  /**
   * Client unsubscribes from a conversation room
   */
  @SubscribeMessage('unsubscribe_conversation')
  async handleUnsubscribe(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    const roomName = `conversation-${data.conversationId}`
    await client.leave(roomName)
    this.logger.log(`User ${client.data.user.sub} left room ${roomName}`)
    return { success: true }
  }

  /**
   * Client sends a message
   */
  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SendMessagePayload
  ) {
    const userId = client.data.user.sub

    // Verify access
    const canAccess = await this.chatDomainService.canUserAccessConversation(
      userId,
      payload.conversationId
    )

    if (!canAccess) {
      return { error: 'Access denied' }
    }

    try {
      // Save message to DB
      const message = await this.chatDomainService.addMessage({
        conversationId: payload.conversationId,
        senderId: userId,
        content: payload.content,
        type: payload.type,
        metadata: payload.metadata
      })

      const roomName = `conversation-${payload.conversationId}`

      // Emit to all clients in the room
      this.server.to(roomName).emit('new_message', {
        ...message,
        sender: {
          id: userId,
          name: client.data.user.email?.split('@')[0] // Basic name from email
        }
      })

      this.logger.log(`Message sent in conversation ${payload.conversationId}`)
      return { success: true, message }
    } catch (error) {
      this.logger.error('Error sending message:', error)
      return { error: 'Failed to send message' }
    }
  }

  /**
   * Client typing indicator
   */
  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingPayload
  ) {
    const userId = client.data.user.sub
    const roomName = `conversation-${payload.conversationId}`

    // Broadcast typing status to others in the room
    client.to(roomName).emit('typing_status', {
      conversationId: payload.conversationId,
      userId,
      isTyping: payload.isTyping
    })

    return { success: true }
  }

  /**
   * Mark messages as read
   */
  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    const userId = client.data.user.sub
    const count = await this.chatDomainService.markMessagesAsRead(
      data.conversationId,
      userId
    )

    // Notify sender that messages were read
    const roomName = `conversation-${data.conversationId}`
    client.to(roomName).emit('messages_read', {
      conversationId: data.conversationId,
      readBy: userId,
      count
    })

    return { success: true, count }
  }

  /**
   * Emit notification to offline user
   */
  emitToUser(userId: string, event: string, payload: unknown) {
    this.server.to(`user-${userId}`).emit(event, payload)
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId)
  }
}
