import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'

import { CreateConversationDto, SendMessageDto } from './application/dtos'
import { ChatDomainService } from './domain/services/chat-domain.service'
import { ChatGateway } from './infrastructure/gateways/chat.gateway'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireUserId } from '~/common/utils/auth-context.util'

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatDomainService: ChatDomainService,
    private readonly chatGateway: ChatGateway
  ) {}

  @Get('conversations')
  async listConversations(
    @User() user: AuthenticatedUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20'
  ) {
    return this.chatDomainService.listUserConversations(
      requireUserId(user),
      parseInt(page, 10),
      parseInt(limit, 10)
    )
  }

  @Get('conversations/:id')
  async getConversation(
    @User() user: AuthenticatedUser,
    @Param('id') id: string
  ) {
    return this.chatDomainService.getConversationForUser(
      requireUserId(user),
      id
    )
  }

  @Get('conversations/:id/messages')
  async getMessages(
    @User() user: AuthenticatedUser,
    @Param('id') conversationId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
    @Query('before') before?: string
  ) {
    return this.chatDomainService.getConversationMessagesForUser(
      requireUserId(user),
      conversationId,
      parseInt(page, 10),
      parseInt(limit, 10),
      before
    )
  }

  @Post('conversations')
  async createConversation(
    @User() user: AuthenticatedUser,
    @Body() dto: CreateConversationDto
  ) {
    const metadata: Record<string, string | number> = {}
    if (dto.contextProductId) metadata.contextProductId = dto.contextProductId
    if (dto.contextOrderId) metadata.contextOrderId = dto.contextOrderId

    return this.chatDomainService.initiateConversation(
      requireUserId(user),
      dto.shopId,
      Object.keys(metadata).length > 0 ? metadata : undefined
    )
  }

  @Post('conversations/:id/messages')
  async sendMessage(
    @User() user: AuthenticatedUser,
    @Param('id') conversationId: string,
    @Body() dto: SendMessageDto
  ) {
    const fullMessage = await this.chatDomainService.sendHttpMessage(
      requireUserId(user),
      conversationId,
      {
        content: dto.content,
        type: dto.type,
        metadata: dto.metadata
      }
    )

    this.chatGateway.server
      .to(`conversation-${conversationId}`)
      .emit('new_message', fullMessage)

    return fullMessage
  }

  @Get('unread-count')
  async getUnreadCount(@User() user: AuthenticatedUser) {
    return this.chatDomainService.getUserUnreadCount(requireUserId(user))
  }
}
