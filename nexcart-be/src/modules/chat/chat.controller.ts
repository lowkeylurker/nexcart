import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Query
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CreateConversationDto, SendMessageDto } from './application/dtos'
import { ChatDomainService } from './domain/services/chat-domain.service'
import { ChatGateway } from './infrastructure/gateways/chat.gateway'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireUserId } from '~/common/utils/auth-context.util'

@Controller('chat')
export class ChatController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatDomainService: ChatDomainService,
    private readonly chatGateway: ChatGateway
  ) {}

  /**
   * GET /chat/conversations
   * List all conversations for the current user
   */
  @Get('conversations')
  async listConversations(
    @User() user: AuthenticatedUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20'
  ) {
    const userId = requireUserId(user)
    const pageNum = Math.max(1, parseInt(page))
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)))
    const skip = (pageNum - 1) * limitNum

    const context = await this.chatDomainService.getUserChatContext(userId)

    // Build where clause based on user role
    const whereClause: Record<string, unknown> = {}
    if (context.buyerId && context.shopIds.length > 0) {
      // User is both buyer and seller
      whereClause.OR = [
        { buyerId: context.buyerId },
        { shopId: { in: context.shopIds } }
      ]
    } else if (context.buyerId) {
      whereClause.buyerId = context.buyerId
    } else if (context.shopIds.length > 0) {
      whereClause.shopId = { in: context.shopIds }
    } else {
      return { conversations: [], total: 0, page: pageNum, limit: limitNum }
    }

    const [conversations, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where: whereClause,
        include: {
          buyer: {
            include: {
              user: {
                select: { id: true, email: true, avatar: true, name: true }
              }
            }
          },
          shop: {
            include: {
              seller: { select: { id: true, name: true, coverPhoto: true } }
            }
          },
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' }
          }
        },
        orderBy: { lastMessageAt: 'desc' },
        skip,
        take: limitNum
      }),
      this.prisma.conversation.count({ where: whereClause })
    ])

    // Add unread count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await this.prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            isRead: false
          }
        })
        return { ...conv, unreadCount }
      })
    )

    return {
      conversations: conversationsWithUnread,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  }

  /**
   * GET /chat/conversations/:id
   * Get a single conversation by ID
   */
  @Get('conversations/:id')
  async getConversation(
    @User() user: AuthenticatedUser,
    @Param('id') id: string
  ) {
    const userId = requireUserId(user)
    const canAccess = await this.chatDomainService.canUserAccessConversation(
      userId,
      id
    )

    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        buyer: {
          include: {
            user: {
              select: { id: true, email: true, avatar: true, name: true }
            }
          }
        },
        shop: {
          include: {
            seller: { select: { id: true, name: true, coverPhoto: true } }
          }
        }
      }
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    return conversation
  }

  /**
   * GET /chat/conversations/:id/messages
   * Get paginated messages for a conversation
   */
  @Get('conversations/:id/messages')
  async getMessages(
    @User() user: AuthenticatedUser,
    @Param('id') conversationId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
    @Query('before') before?: string // cursor for infinite scroll
  ) {
    const userId = requireUserId(user)
    const canAccess = await this.chatDomainService.canUserAccessConversation(
      userId,
      conversationId
    )

    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const pageNum = Math.max(1, parseInt(page))
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)))

    const whereClause: Record<string, unknown> = { conversationId }
    if (before) {
      whereClause.createdAt = { lt: new Date(before) }
    }

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: whereClause,
        include: {
          sender: {
            select: { id: true, email: true, avatar: true, name: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limitNum,
        skip: before ? 0 : (pageNum - 1) * limitNum
      }),
      this.prisma.message.count({ where: { conversationId } })
    ])

    // Mark messages as read
    await this.chatDomainService.markMessagesAsRead(conversationId, userId)

    return {
      messages: messages.reverse(), // Return in chronological order
      total,
      page: pageNum,
      limit: limitNum,
      hasMore: messages.length === limitNum
    }
  }

  /**
   * POST /chat/conversations
   * Create or get existing conversation (idempotent)
   */
  @Post('conversations')
  async createConversation(
    @User() user: AuthenticatedUser,
    @Body() dto: CreateConversationDto
  ) {
    const userId = requireUserId(user)
    // Get buyer ID for the current user
    const context = await this.chatDomainService.getUserChatContext(userId)

    if (!context.buyerId) {
      throw new ForbiddenException('Only buyers can initiate conversations')
    }

    // Verify shop exists
    const shop = await this.prisma.shop.findUnique({
      where: { id: dto.shopId }
    })

    if (!shop) {
      throw new NotFoundException('Shop not found')
    }

    // Create or get conversation
    const metadata: Record<string, string | number> = {}
    if (dto.contextProductId) metadata.contextProductId = dto.contextProductId
    if (dto.contextOrderId) metadata.contextOrderId = dto.contextOrderId

    const conversation = await this.chatDomainService.getOrCreateConversation({
      buyerId: context.buyerId,
      shopId: dto.shopId,
      metadata:
        Object.keys(metadata).length > 0
          ? (metadata as Prisma.InputJsonValue)
          : undefined
    })

    // Fetch full conversation with relations
    const fullConversation = await this.prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: {
        buyer: {
          include: {
            user: {
              select: { id: true, email: true, avatar: true, name: true }
            }
          }
        },
        shop: {
          include: {
            seller: { select: { id: true, name: true, coverPhoto: true } }
          }
        }
      }
    })

    return fullConversation
  }

  /**
   * POST /chat/conversations/:id/messages
   * Send a message via HTTP (alternative to WebSocket)
   */
  @Post('conversations/:id/messages')
  async sendMessage(
    @User() user: AuthenticatedUser,
    @Param('id') conversationId: string,
    @Body() dto: SendMessageDto
  ) {
    const userId = requireUserId(user)
    const canAccess = await this.chatDomainService.canUserAccessConversation(
      userId,
      conversationId
    )

    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const message = await this.chatDomainService.addMessage({
      conversationId,
      senderId: userId,
      content: dto.content,
      type: dto.type || 'TEXT',
      metadata: dto.metadata
    })

    // Get full message with sender
    const fullMessage = await this.prisma.message.findUnique({
      where: { id: message.id },
      include: {
        sender: { select: { id: true, email: true, avatar: true, name: true } }
      }
    })

    // Emit via WebSocket
    this.chatGateway.server
      .to(`conversation-${conversationId}`)
      .emit('new_message', fullMessage)

    return fullMessage
  }

  /**
   * GET /chat/unread-count
   * Get total unread message count for the user
   */
  @Get('unread-count')
  async getUnreadCount(@User() user: AuthenticatedUser) {
    const userId = requireUserId(user)
    const context = await this.chatDomainService.getUserChatContext(userId)

    if (!context.buyerId && context.shopIds.length === 0) {
      return { count: 0 }
    }

    // Build where clause
    const conversationWhere: Record<string, unknown> = {}
    if (context.buyerId && context.shopIds.length > 0) {
      conversationWhere.OR = [
        { buyerId: context.buyerId },
        { shopId: { in: context.shopIds } }
      ]
    } else if (context.buyerId) {
      conversationWhere.buyerId = context.buyerId
    } else {
      conversationWhere.shopId = { in: context.shopIds }
    }

    const count = await this.prisma.message.count({
      where: {
        conversation: conversationWhere,
        senderId: { not: userId },
        isRead: false
      }
    })

    return { count }
  }
}
