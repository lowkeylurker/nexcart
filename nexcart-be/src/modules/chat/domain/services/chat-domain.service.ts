import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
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

/**
 * Chat Domain Service
 * Contains business logic for chat operations
 */
@Injectable()
export class ChatDomainService {
  constructor(private readonly prisma: PrismaService) {}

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
      // Create message
      this.prisma.message.create({
        data: {
          conversationId: input.conversationId,
          senderId: input.senderId,
          content: input.content,
          type: input.type,
          metadata: input.metadata
        }
      }),
      // Update conversation last message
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
      include: {
        buyer: { select: { id: true } },
        seller: {
          include: {
            shops: { select: { id: true } }
          }
        }
      }
    })

    return {
      buyerId: user?.buyer?.id,
      shopIds: user?.seller?.shops.map((s) => s.id) || []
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
