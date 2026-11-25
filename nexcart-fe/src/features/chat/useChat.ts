'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'
import { Socket } from 'socket.io-client'

import {
  getConversationsApi,
  getMessagesApi,
  getUnreadCountApi,
  type Conversation,
  type Message
} from '@/features/chat/chat.service'
import {
  chatKeys,
  useCreateConversationMutation,
  useSendMessageMutation
} from '@/features/chat/queries'
import { getChatSocket, disconnectChatSocket } from '@/lib/socket'
import { useAuth } from '@/providers/AuthProvider'
import { useChatStore } from '@/stores/useChatStore'

interface TypingUser {
  conversationId: string
  userId: string
  isTyping: boolean
  timestamp: number
}

export interface UseChatReturn {
  // State
  conversations: Conversation[]
  activeConversation: Conversation | null
  messages: Message[]
  activeConversationId: string | null
  isWidgetOpen: boolean
  isMinimized: boolean
  isLoadingConversations: boolean
  isLoadingMessages: boolean
  isSendingMessage: boolean
  totalUnreadCount: number
  onlineUsers: Set<string>
  typingUsers: Set<string>

  // Actions
  openWidget: () => void
  closeWidget: () => void
  minimizeWidget: () => void
  toggleWidget: () => void
  loadConversations: () => Promise<void>
  loadMessages: (conversationId: string, loadMore?: boolean) => Promise<void>
  sendMessage: (
    content: string,
    type?: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'
  ) => Promise<void>
  startConversation: (
    shopId: number,
    contextProductId?: string
  ) => Promise<string | null>
  setActiveConversation: (conversation: Conversation | null) => void
  sendTypingIndicator: (isTyping: boolean) => void

  // Socket state
  isConnected: boolean
}

export function useChat(): UseChatReturn {
  const { isSignedIn, getToken } = useAuth()
  const queryClient = useQueryClient()
  const socketRef = useRef<Socket | null>(null)
  const isConnectedRef = useRef(false)

  const {
    conversations,
    messages,
    activeConversationId,
    isWidgetOpen,
    isMinimized,
    isLoadingConversations,
    isLoadingMessages,
    isSending,
    totalUnreadCount,
    onlineUsers,
    typingUsers,
    setActiveConversation: storeSetActiveConversation,
    setConversations,
    addConversation,
    setMessages,
    addMessage,
    prependMessages,
    markMessagesAsRead,
    setUserOnline,
    setUserOffline,
    setTypingStatus,
    openWidget,
    closeWidget,
    minimizeWidget,
    toggleWidget,
    setLoadingConversations,
    setLoadingMessages,
    setSending,
    setTotalUnreadCount,
    reset
  } = useChatStore()

  const createConversationMutation = useCreateConversationMutation()
  const sendMessageMutation = useSendMessageMutation()

  // Initialize socket connection
  useEffect(() => {
    if (!isSignedIn) {
      disconnectChatSocket()
      reset()
      return
    }

    let cancelled = false
    let socket: Socket | null = null

    getToken()
      .then((token) => {
        if (cancelled || !token) return

        socket = getChatSocket(token)
        socketRef.current = socket

        socket.on('connect', () => {
          isConnectedRef.current = true
        })

        socket.on('disconnect', () => {
          isConnectedRef.current = false
        })

        socket.on('new_message', (message: Message) => {
          addMessage(message)
        })

        socket.on('user_online', ({ userId }: { userId: string }) => {
          setUserOnline(userId)
        })

        socket.on('user_offline', ({ userId }: { userId: string }) => {
          setUserOffline(userId)
        })

        socket.on(
          'typing_status',
          ({
            conversationId,
            userId,
            isTyping
          }: {
            conversationId: string
            userId: string
            isTyping: boolean
          }) => {
            setTypingStatus(conversationId, userId, isTyping)
          }
        )

        socket.on('messages_read', () => {
          // Read status update acknowledged
        })

        loadConversations()
        loadUnreadCount()
      })
      .catch(() => {
        // Ignore transient token errors
      })

    return () => {
      cancelled = true
      if (socket) {
        socket.off('connect')
        socket.off('disconnect')
        socket.off('new_message')
        socket.off('user_online')
        socket.off('user_offline')
        socket.off('typing_status')
        socket.off('messages_read')
      }
      socketRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken])

  // Subscribe to active conversation room
  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !activeConversationId) return

    socket.emit('subscribe_conversation', {
      conversationId: activeConversationId
    })

    return () => {
      socket.emit('unsubscribe_conversation', {
        conversationId: activeConversationId
      })
    }
  }, [activeConversationId])

  const loadUnreadCount = async () => {
    const result = await queryClient.fetchQuery({
      queryKey: chatKeys.unreadCount(),
      queryFn: () => getUnreadCountApi()
    })
    setTotalUnreadCount(result.count)
  }

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true)
    try {
      const result = await queryClient.fetchQuery({
        queryKey: chatKeys.conversations(),
        queryFn: () => getConversationsApi()
      })
      if (result) {
        setConversations(result.conversations)
      }
    } finally {
      setLoadingConversations(false)
    }
  }, [queryClient, setLoadingConversations, setConversations])

  const loadMessages = useCallback(
    async (conversationId: string, loadMore = false) => {
      setLoadingMessages(true)
      try {
        const currentMessages = loadMore ? messages : []
        const before =
          loadMore && currentMessages.length > 0
            ? currentMessages[0].createdAt
            : undefined

        const result = await queryClient.fetchQuery({
          queryKey: chatKeys.messages(conversationId, 1, 50, before),
          queryFn: () => getMessagesApi(conversationId, 1, 50, before)
        })
        if (result) {
          if (loadMore) {
            prependMessages(result.messages)
          } else {
            setMessages(result.messages)
          }
        }

        // Mark as read
        markMessagesAsRead(conversationId)
        socketRef.current?.emit('mark_read', { conversationId })
      } finally {
        setLoadingMessages(false)
      }
    },
    [
      queryClient,
      messages,
      setLoadingMessages,
      setMessages,
      prependMessages,
      markMessagesAsRead
    ]
  )

  const sendMessage = useCallback(
    async (
      content: string,
      type: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD' = 'TEXT'
    ) => {
      if (!activeConversationId || !content.trim()) return

      setSending(true)
      try {
        // Send via HTTP (fallback) or socket
        if (socketRef.current?.connected) {
          socketRef.current.emit('send_message', {
            conversationId: activeConversationId,
            content,
            type
          })
        } else {
          await sendMessageMutation.mutateAsync({
            conversationId: activeConversationId,
            input: { content, type }
          })
        }
      } finally {
        setSending(false)
      }
    },
    [activeConversationId, sendMessageMutation, setSending]
  )

  const startConversation = useCallback(
    async (
      shopId: number,
      contextProductId?: string
    ): Promise<string | null> => {
      try {
        const conversation = await createConversationMutation.mutateAsync({
          shopId,
          contextProductId
        })

        if (conversation) {
          addConversation(conversation)
          storeSetActiveConversation(conversation.id)
          openWidget()
          return conversation.id
        }
        return null
      } catch (error) {
        console.error('Failed to start conversation:', error)
        return null
      }
    },
    [
      addConversation,
      createConversationMutation,
      storeSetActiveConversation,
      openWidget
    ]
  )

  const sendTypingIndicator = useCallback(
    (isTyping: boolean) => {
      if (!activeConversationId || !socketRef.current?.connected) return

      socketRef.current.emit('typing', {
        conversationId: activeConversationId,
        isTyping
      })
    },
    [activeConversationId]
  )

  // Get active conversation object from ID
  const activeConversation = activeConversationId
    ? conversations.find((c) => c.id === activeConversationId) || null
    : null

  // Convert typingUsers array to a Set of conversation IDs that have typing users
  const typingConversationIds = new Set(
    typingUsers.filter((t) => t.isTyping).map((t) => t.conversationId)
  )

  // Wrapper for setActiveConversation that accepts Conversation | null
  const setActiveConversation = useCallback(
    (conversation: Conversation | null) => {
      storeSetActiveConversation(conversation?.id || null)
    },
    [storeSetActiveConversation]
  )

  return {
    // State
    conversations,
    activeConversation,
    messages,
    activeConversationId,
    isWidgetOpen,
    isMinimized,
    isLoadingConversations,
    isLoadingMessages,
    isSendingMessage: isSending,
    totalUnreadCount,
    onlineUsers,
    typingUsers: typingConversationIds,

    // Actions
    openWidget,
    closeWidget,
    minimizeWidget,
    toggleWidget,
    loadConversations,
    loadMessages,
    sendMessage,
    startConversation,
    setActiveConversation,
    sendTypingIndicator,

    // Socket state
    isConnected: isConnectedRef.current
  }
}
