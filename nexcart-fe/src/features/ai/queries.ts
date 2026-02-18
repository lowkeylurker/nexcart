import { useMutation, useQuery } from '@tanstack/react-query'

import { getAiStatus, sendAiChatMessage } from './ai.service'

export const aiKeys = {
  all: ['ai'] as const,
  status: () => [...aiKeys.all, 'status'] as const,
  chat: (message?: string) => [...aiKeys.all, 'chat', message ?? ''] as const
}

export const useAiStatusQuery = () =>
  useQuery({
    queryKey: aiKeys.status(),
    queryFn: () => getAiStatus()
  })

export const useSendAiChatMutation = () =>
  useMutation({
    mutationFn: (message: string) => sendAiChatMessage(message)
  })
