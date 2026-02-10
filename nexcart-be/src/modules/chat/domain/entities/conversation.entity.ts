// Chat Domain Entities and Value Objects

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  PRODUCT_CARD = 'PRODUCT_CARD'
}

export interface ConversationMetadata {
  contextProductId?: string
  contextOrderId?: string
}

export interface MessageEntity {
  id: string
  conversationId: string
  senderId: string
  content: string
  type: MessageType
  isRead: boolean
  metadata?: Record<string, unknown>
  createdAt: Date
}

export interface ConversationEntity {
  id: string
  buyerId: string
  shopId: number
  lastMessageAt: Date
  lastMessageSnippet?: string | null
  metadata?: ConversationMetadata | null
  createdAt: Date
  updatedAt: Date
  messages?: MessageEntity[]
}

/**
 * Conversation Aggregate Root
 * Encapsulates all business logic related to conversations
 */
export class Conversation {
  constructor(private readonly props: ConversationEntity) {}

  get id(): string {
    return this.props.id
  }

  get buyerId(): string {
    return this.props.buyerId
  }

  get shopId(): number {
    return this.props.shopId
  }

  get lastMessageAt(): Date {
    return this.props.lastMessageAt
  }

  get lastMessageSnippet(): string | null | undefined {
    return this.props.lastMessageSnippet
  }

  get metadata(): ConversationMetadata | null | undefined {
    return this.props.metadata
  }

  /**
   * Check if a user can access this conversation
   */
  canAccess(
    userId: string,
    userBuyerId?: string,
    userShopIds?: number[]
  ): boolean {
    // User is the buyer
    if (userBuyerId && userBuyerId === this.buyerId) {
      return true
    }
    // User owns the shop
    if (userShopIds && userShopIds.includes(this.shopId)) {
      return true
    }
    return false
  }

  /**
   * Create snippet from message content
   */
  static createSnippet(content: string, maxLength = 50): string {
    if (content.length <= maxLength) return content
    return content.substring(0, maxLength) + '...'
  }

  toJSON(): ConversationEntity {
    return { ...this.props }
  }
}
