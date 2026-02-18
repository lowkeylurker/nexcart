import { create } from 'zustand'

import type { Conversation, Message } from '@/features/chat/chat.service'

// -----------------------------
// Types
// -----------------------------

// Message types enum
export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  PRODUCT_CARD = 'PRODUCT_CARD'
}

interface TypingUser {
  conversationId: string
  userId: string
  isTyping: boolean
  timestamp: number
}

interface ChatState {
  // Current active conversation
  activeConversationId: string | null
  // List of conversations
  conversations: Conversation[]
  // Messages for active conversation
  messages: Message[]
  // Online users
  onlineUsers: Set<string>
  // Typing indicators
  typingUsers: TypingUser[]
  // UI state
  isWidgetOpen: boolean
  isMinimized: boolean
  // Loading states
  isLoadingConversations: boolean
  isLoadingMessages: boolean
  isSending: boolean
  // Unread count
  totalUnreadCount: number
}

interface ChatActions {
  // Conversation actions
  setActiveConversation: (conversationId: string | null) => void
  setConversations: (conversations: Conversation[]) => void
  addConversation: (conversation: Conversation) => void
  updateConversation: (
    conversationId: string,
    updates: Partial<Conversation>
  ) => void

  // Message actions
  setMessages: (messages: Message[]) => void
  addMessage: (message: Message) => void
  prependMessages: (messages: Message[]) => void
  markMessagesAsRead: (conversationId: string) => void

  // Online status
  setUserOnline: (userId: string) => void
  setUserOffline: (userId: string) => void

  // Typing indicators
  setTypingStatus: (
    conversationId: string,
    userId: string,
    isTyping: boolean
  ) => void

  // UI actions
  openWidget: () => void
  closeWidget: () => void
  minimizeWidget: () => void
  toggleWidget: () => void

  // Loading states
  setLoadingConversations: (loading: boolean) => void
  setLoadingMessages: (loading: boolean) => void
  setSending: (sending: boolean) => void

  // Unread count
  setTotalUnreadCount: (count: number) => void
  decrementUnreadCount: (amount: number) => void

  // Reset
  reset: () => void
}

const initialState: ChatState = {
  activeConversationId: null,
  conversations: [],
  messages: [],
  onlineUsers: new Set(),
  typingUsers: [],
  isWidgetOpen: false,
  isMinimized: false,
  isLoadingConversations: false,
  isLoadingMessages: false,
  isSending: false,
  totalUnreadCount: 0
}

export const useChatStore = create<ChatState & ChatActions>((set, get) => ({
  ...initialState,

  // Conversation actions
  setActiveConversation: (conversationId) => {
    set({ activeConversationId: conversationId, messages: [] })
  },

  setConversations: (conversations) => {
    set({ conversations })
  },

  addConversation: (conversation) => {
    const { conversations } = get()
    // Check if conversation already exists
    const exists = conversations.some((c) => c.id === conversation.id)
    if (!exists) {
      set({ conversations: [conversation, ...conversations] })
    }
  },

  updateConversation: (conversationId, updates) => {
    const { conversations } = get()
    set({
      conversations: conversations.map((c) =>
        c.id === conversationId ? { ...c, ...updates } : c
      )
    })
  },

  // Message actions
  setMessages: (messages) => {
    set({ messages })
  },

  addMessage: (message) => {
    const { messages, conversations, activeConversationId } = get()

    // Add to messages if it's for active conversation
    if (message.conversationId === activeConversationId) {
      // Avoid duplicates
      if (!messages.some((m) => m.id === message.id)) {
        set({ messages: [...messages, message] })
      }
    }

    // Update conversation's last message
    set({
      conversations: conversations.map((c) => {
        if (c.id === message.conversationId) {
          return {
            ...c,
            lastMessageAt: message.createdAt,
            lastMessageSnippet:
              message.content.length > 50
                ? message.content.substring(0, 50) + '...'
                : message.content,
            unreadCount:
              c.id !== activeConversationId
                ? (c.unreadCount || 0) + 1
                : c.unreadCount
          }
        }
        return c
      })
    })
  },

  prependMessages: (newMessages) => {
    const { messages } = get()
    const existingIds = new Set(messages.map((m) => m.id))
    const uniqueNew = newMessages.filter((m) => !existingIds.has(m.id))
    set({ messages: [...uniqueNew, ...messages] })
  },

  markMessagesAsRead: (conversationId) => {
    const { conversations, totalUnreadCount } = get()
    const conv = conversations.find((c) => c.id === conversationId)
    const unreadToRemove = conv?.unreadCount || 0

    set({
      conversations: conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
      totalUnreadCount: Math.max(0, totalUnreadCount - unreadToRemove)
    })
  },

  // Online status
  setUserOnline: (userId) => {
    const { onlineUsers } = get()
    const newSet = new Set(onlineUsers)
    newSet.add(userId)
    set({ onlineUsers: newSet })
  },

  setUserOffline: (userId) => {
    const { onlineUsers } = get()
    const newSet = new Set(onlineUsers)
    newSet.delete(userId)
    set({ onlineUsers: newSet })
  },

  // Typing indicators
  setTypingStatus: (conversationId, userId, isTyping) => {
    const { typingUsers } = get()

    if (isTyping) {
      // Add or update typing user
      const existing = typingUsers.find(
        (t) => t.conversationId === conversationId && t.userId === userId
      )
      if (existing) {
        set({
          typingUsers: typingUsers.map((t) =>
            t.conversationId === conversationId && t.userId === userId
              ? { ...t, timestamp: Date.now() }
              : t
          )
        })
      } else {
        set({
          typingUsers: [
            ...typingUsers,
            { conversationId, userId, isTyping: true, timestamp: Date.now() }
          ]
        })
      }
    } else {
      // Remove typing user
      set({
        typingUsers: typingUsers.filter(
          (t) => !(t.conversationId === conversationId && t.userId === userId)
        )
      })
    }
  },

  // UI actions
  openWidget: () => set({ isWidgetOpen: true, isMinimized: false }),
  closeWidget: () => set({ isWidgetOpen: false, isMinimized: false }),
  minimizeWidget: () => set({ isMinimized: true }),
  toggleWidget: () => {
    const { isWidgetOpen, isMinimized } = get()
    if (isMinimized) {
      set({ isMinimized: false })
    } else if (isWidgetOpen) {
      set({ isWidgetOpen: false })
    } else {
      set({ isWidgetOpen: true, isMinimized: false })
    }
  },

  // Loading states
  setLoadingConversations: (loading) =>
    set({ isLoadingConversations: loading }),
  setLoadingMessages: (loading) => set({ isLoadingMessages: loading }),
  setSending: (sending) => set({ isSending: sending }),

  // Unread count
  setTotalUnreadCount: (count) => set({ totalUnreadCount: count }),
  decrementUnreadCount: (amount) => {
    const { totalUnreadCount } = get()
    set({ totalUnreadCount: Math.max(0, totalUnreadCount - amount) })
  },

  // Reset
  reset: () => set(initialState)
}))
