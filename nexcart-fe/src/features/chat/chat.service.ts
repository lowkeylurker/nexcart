import http from '@/lib/http'

export interface ConversationUser {
  id: string
  email: string
  avatar: string | null
  name: string | null
}

export interface ConversationBuyer {
  id: string
  name: string | null
  user: ConversationUser
}

export interface ConversationSeller {
  id: string
  name: string | null
  coverPhoto: string | null
}

export interface ConversationShop {
  id: number
  name?: string | null
  logoUrl?: string | null
  phone?: string | null
  seller?: ConversationSeller
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  type: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
  isRead: boolean
  metadata?: Record<string, unknown>
  createdAt: string
  sender?: ConversationUser
}

export interface Conversation {
  id: string
  buyerId: string
  shopId: number
  lastMessageAt: string
  lastMessageSnippet: string | null
  metadata?: {
    contextProductId?: string
    contextOrderId?: string
  }
  createdAt: string
  updatedAt: string
  buyer: ConversationBuyer
  shop: ConversationShop
  messages?: Message[]
  unreadCount?: number
}

export interface ConversationsResponse {
  conversations: Conversation[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface MessagesResponse {
  messages: Message[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateConversationInput {
  shopId: number
  contextProductId?: string
  contextOrderId?: string
}

export interface SendMessageInput {
  content: string
  type?: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
  metadata?: Record<string, unknown>
}

const CHAT_API_PREFIX = '/chat'

/**
 * Get all conversations for the current user
 */
export const getConversationsApi = async (
  page = 1,
  limit = 20
): Promise<ConversationsResponse | null> => {
  try {
    const response = await http.get<ConversationsResponse>(
      `${CHAT_API_PREFIX}/conversations?page=${page}&limit=${limit}`,
      { credentials: 'include' }
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Get a single conversation by ID
 */
export const getConversationApi = async (
  conversationId: string
): Promise<Conversation | null> => {
  try {
    const response = await http.get<Conversation>(
      `${CHAT_API_PREFIX}/conversations/${conversationId}`,
      { credentials: 'include' }
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Get messages for a conversation
 */
export const getMessagesApi = async (
  conversationId: string,
  page = 1,
  limit = 50,
  before?: string
): Promise<MessagesResponse | null> => {
  try {
    let url = `${CHAT_API_PREFIX}/conversations/${conversationId}/messages?page=${page}&limit=${limit}`
    if (before) url += `&before=${before}`

    const response = await http.get<MessagesResponse>(url, {
      credentials: 'include'
    })
    return response.data
  } catch {
    return null
  }
}

/**
 * Create or get existing conversation (idempotent)
 */
export const createConversationApi = async (
  input: CreateConversationInput
): Promise<Conversation | null> => {
  try {
    const response = await http.post<Conversation>(
      `${CHAT_API_PREFIX}/conversations`,
      input as unknown as Record<string, unknown>,
      { credentials: 'include' }
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Send a message via HTTP
 */
export const sendMessageApi = async (
  conversationId: string,
  input: SendMessageInput
): Promise<Message | null> => {
  try {
    const response = await http.post<Message>(
      `${CHAT_API_PREFIX}/conversations/${conversationId}/messages`,
      input as unknown as Record<string, unknown>,
      { credentials: 'include' }
    )
    return response.data
  } catch {
    return null
  }
}

/**
 * Get unread message count
 */
export const getUnreadCountApi = async (): Promise<{ count: number }> => {
  try {
    const response = await http.get<{ count: number }>(
      `${CHAT_API_PREFIX}/unread-count`,
      { credentials: 'include' }
    )
    return response.data
  } catch {
    return { count: 0 }
  }
}
