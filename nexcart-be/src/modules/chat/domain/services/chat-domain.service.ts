import {
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { Prisma, Role } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import {
  Conversation,
  ConversationEntity,
  MessageEntity
} from '../entities/conversation.entity'

export interface CreateConversationInput {
  buyerId: string
  shopId: number
  metadata?: Prisma.InputJsonValue
}

export interface CreateMessageInput {
  conversationId: string
  senderId: string
  content: string
  type: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
  metadata?: Prisma.InputJsonValue
}

const USER_SUMMARY_SELECT = {
  id: true,
  email: true,
  avatar: true,
  name: true
} as const

const CONVERSATION_PARTICIPANTS_INCLUDE = {
  buyer: {
    include: {
      user: { select: USER_SUMMARY_SELECT }
    }
  },
  shop: {
    select: { id: true, name: true, logoUrl: true, phone: true }
  }
} as const

/**
 * Chat Domain Service
 * Contains business logic and queries for chat operations
 */
@Injectable()
export class ChatDomainService {
  constructor(private readonly prisma: PrismaService) {}

  private buildUserConversationWhere(context: {
    buyerId?: string
    shopIds: number[]
  }): Prisma.ConversationWhereInput | null {
    if (context.buyerId && context.shopIds.length > 0) {
      return {
        OR: [{ buyerId: context.buyerId }, { shopId: { in: context.shopIds } }]
      }
    }
    if (context.buyerId) {
      return { buyerId: context.buyerId }
    }
    if (context.shopIds.length > 0) {
      return { shopId: { in: context.shopIds } }
    }
    return null
  }

  /**
   * List conversations for the user with batched unread counts
   */
  async listUserConversations(userId: string, page: number, limit: number) {
    const pageNum = Math.max(1, page || 1)
    const limitNum = Math.min(50, Math.max(1, limit || 20))
    const skip = (pageNum - 1) * limitNum

    const context = await this.getUserChatContext(userId)
    const whereClause = this.buildUserConversationWhere(context)

    if (!whereClause) {
      return { conversations: [], total: 0, page: pageNum, limit: limitNum }
    }

    const [conversations, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where: whereClause,
        include: {
          ...CONVERSATION_PARTICIPANTS_INCLUDE,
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

    const conversationIds = conversations.map((c) => c.id)
    const unreadGroups =
      conversationIds.length > 0
        ? await this.prisma.message.groupBy({
            by: ['conversationId'],
            where: {
              conversationId: { in: conversationIds },
              senderId: { not: userId },
              isRead: false
            },
            _count: { _all: true }
          })
        : []

    const unreadMap = new Map(
      unreadGroups.map((g) => [g.conversationId, g._count._all])
    )

    return {
      conversations: conversations.map((conv) => ({
        ...conv,
        unreadCount: unreadMap.get(conv.id) ?? 0
      })),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  }

  /**
   * Fetch single conversation after verifying participant access
   */
  async getConversationForUser(userId: string, conversationId: string) {
    const canAccess = await this.canUserAccessConversation(
      userId,
      conversationId
    )
    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: CONVERSATION_PARTICIPANTS_INCLUDE
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    return conversation
  }

  /**
   * Fetch paginated messages for a conversation and mark others' unread messages read
   */
  async getConversationMessagesForUser(
    userId: string,
    conversationId: string,
    page: number,
    limit: number,
    before?: string
  ) {
    const canAccess = await this.canUserAccessConversation(
      userId,
      conversationId
    )
    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const pageNum = Math.max(1, page || 1)
    const limitNum = Math.min(100, Math.max(1, limit || 50))

    const whereClause: Prisma.MessageWhereInput = { conversationId }
    if (before) {
      whereClause.createdAt = { lt: new Date(before) }
    }

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: whereClause,
        include: {
          sender: { select: USER_SUMMARY_SELECT }
        },
        orderBy: { createdAt: 'desc' },
        take: limitNum,
        skip: before ? 0 : (pageNum - 1) * limitNum
      }),
      this.prisma.message.count({ where: { conversationId } })
    ])

    await this.markMessagesAsRead(conversationId, userId)

    return {
      messages: messages.reverse(),
      total,
      page: pageNum,
      limit: limitNum,
      hasMore: messages.length === limitNum
    }
  }

  /**
   * Initiate (or retrieve existing) buyer-shop conversation with full participant data
   */
  async initiateConversation(
    userId: string,
    shopId: number,
    metadata?: Prisma.InputJsonValue
  ) {
    const context = await this.getUserChatContext(userId)
    if (!context.buyerId) {
      throw new ForbiddenException('Only buyers can initiate conversations')
    }

    const shop = await this.prisma.shop.findUnique({
      where: { id: shopId },
      select: { id: true }
    })
    if (!shop) {
      throw new NotFoundException('Shop not found')
    }

    const conversation = await this.getOrCreateConversation({
      buyerId: context.buyerId,
      shopId,
      metadata
    })

    return this.prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: CONVERSATION_PARTICIPANTS_INCLUDE
    })
  }

  /**
   * Send message via HTTP and return hydrated message with sender
   */
  async sendHttpMessage(
    userId: string,
    conversationId: string,
    input: {
      content: string
      type?: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
      metadata?: Prisma.InputJsonValue
    }
  ) {
    const canAccess = await this.canUserAccessConversation(
      userId,
      conversationId
    )
    if (!canAccess) {
      throw new ForbiddenException('You cannot access this conversation')
    }

    const message = await this.addMessage({
      conversationId,
      senderId: userId,
      content: input.content,
      type: input.type || 'TEXT',
      metadata: input.metadata
    })

    return this.prisma.message.findUnique({
      where: { id: message.id },
      include: {
        sender: { select: USER_SUMMARY_SELECT }
      }
    })
  }

  /**
   * Count total unread messages across user conversations
   */
  async getUserUnreadCount(userId: string): Promise<{ count: number }> {
    const context = await this.getUserChatContext(userId)
    const whereClause = this.buildUserConversationWhere(context)

    if (!whereClause) {
      return { count: 0 }
    }

    const count = await this.prisma.message.count({
      where: {
        conversation: whereClause,
        senderId: { not: userId },
        isRead: false
      }
    })

    return { count }
  }

  /**
   * Get or create a conversation between buyer and shop
   * Idempotent operation
   */
  async getOrCreateConversation(
    input: CreateConversationInput
  ): Promise<ConversationEntity> {
    const existing = await this.prisma.conversation.findUnique({
      where: {
        buyerId_shopId: {
          buyerId: input.buyerId,
          shopId: input.shopId
        }
      }
    })

    if (existing) {
      return existing as ConversationEntity
    }

    const conversation = await this.prisma.conversation.create({
      data: {
        buyerId: input.buyerId,
        shopId: input.shopId,
        metadata: input.metadata
      }
    })

    return conversation as ConversationEntity
  }

  /**
   * Add a message to conversation and update conversation metadata
   */
  async addMessage(input: CreateMessageInput): Promise<MessageEntity> {
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId: input.conversationId,
          senderId: input.senderId,
          content: input.content,
          type: input.type,
          metadata: input.metadata
        }
      }),
      this.prisma.conversation.update({
        where: { id: input.conversationId },
        data: {
          lastMessageAt: new Date(),
          lastMessageSnippet: Conversation.createSnippet(input.content)
        }
      })
    ])

    return message as unknown as MessageEntity
  }

  /**
   * Mark messages as read for a user
   */
  async markMessagesAsRead(
    conversationId: string,
    readerId: string
  ): Promise<number> {
    const result = await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: readerId },
        isRead: false
      },
      data: { isRead: true }
    })

    return result.count
  }

  /**
   * Get user's buyer and shop IDs for authorization
   */
  async getUserChatContext(
    userId: string
  ): Promise<{ buyerId?: string; shopIds: number[] }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        buyer: { select: { id: true } }
      }
    })

    let shopIds: number[] = []
    if (user?.role === Role.ADMIN) {
      const shops = await this.prisma.shop.findMany({
        where: { isDeleted: false },
        select: { id: true }
      })
      shopIds = shops.map((s) => s.id)
    }

    return {
      buyerId: user?.buyer?.id,
      shopIds
    }
  }

  /**
   * Verify user can access a conversation
   */
  async canUserAccessConversation(
    userId: string,
    conversationId: string
  ): Promise<boolean> {
    const context = await this.getUserChatContext(userId)
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId }
    })

    if (!conversation) return false

    const conv = new Conversation(conversation as ConversationEntity)
    return conv.canAccess(userId, context.buyerId, context.shopIds)
  }
}
