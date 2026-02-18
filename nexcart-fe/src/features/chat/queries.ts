import { useMutation, useQuery } from '@tanstack/react-query'

import {
  createConversationApi,
  getConversationApi,
  getConversationsApi,
  getMessagesApi,
  getUnreadCountApi,
  sendMessageApi,
  type CreateConversationInput,
  type SendMessageInput
} from './chat.service'

export const chatKeys = {
  all: ['chat'] as const,
  conversations: (page?: number, limit?: number) =>
    [...chatKeys.all, 'conversations', page ?? 1, limit ?? 20] as const,
  conversation: (conversationId?: string) =>
    [...chatKeys.all, 'conversation', conversationId ?? 'unknown'] as const,
  messages: (
    conversationId?: string,
    page?: number,
    limit?: number,
    before?: string
  ) =>
    [
      ...chatKeys.all,
      'messages',
      conversationId ?? 'unknown',
      page ?? 1,
      limit ?? 50,
      before ?? ''
    ] as const,
  unreadCount: () => [...chatKeys.all, 'unread-count'] as const
}

export const useConversationsQuery = (page = 1, limit = 20) =>
  useQuery({
    queryKey: chatKeys.conversations(page, limit),
    queryFn: () => getConversationsApi(page, limit)
  })

export const useConversationQuery = (conversationId?: string) =>
  useQuery({
    queryKey: chatKeys.conversation(conversationId),
    queryFn: () => getConversationApi(String(conversationId)),
    enabled: !!conversationId
  })

export const useMessagesQuery = (
  conversationId?: string,
  page = 1,
  limit = 50,
  before?: string
) =>
  useQuery({
    queryKey: chatKeys.messages(conversationId, page, limit, before),
    queryFn: () => getMessagesApi(String(conversationId), page, limit, before),
    enabled: !!conversationId
  })

export const useUnreadCountQuery = () =>
  useQuery({
    queryKey: chatKeys.unreadCount(),
    queryFn: () => getUnreadCountApi()
  })

export const useCreateConversationMutation = () =>
  useMutation({
    mutationFn: (input: CreateConversationInput) => createConversationApi(input)
  })

export const useSendMessageMutation = () =>
  useMutation({
    mutationFn: ({
      conversationId,
      input
    }: {
      conversationId: string
      input: SendMessageInput
    }) => sendMessageApi(String(conversationId), input)
  })
