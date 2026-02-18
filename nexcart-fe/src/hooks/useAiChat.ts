'use client'

import { useCallback, useState } from 'react'

import type { AiChatResponse } from '@/features/ai/ai.service'
import { useSendAiChatMutation } from '@/features/ai/queries'

export interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  content: string
  relatedProducts?: AiChatResponse['relatedProducts']
  timestamp: Date
}

interface UseAiChatReturn {
  messages: ChatMessage[]
  isLoading: boolean
  sendMessage: (text: string) => Promise<void>
  clearMessages: () => void
}

/**
 * Hook for AI chat functionality
 */
export function useAiChat(): UseAiChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'bot',
      content:
        'Xin chào! Tôi là NexCart AI Assistant. Tôi có thể giúp bạn tìm kiếm và tư vấn sản phẩm. Hãy hỏi tôi bất cứ điều gì! 🛍️',
      timestamp: new Date()
    }
  ])
  const [isLoading, setIsLoading] = useState(false)
  const sendAiChatMutation = useSendAiChatMutation()

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return

      // Add user message
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text.trim(),
        timestamp: new Date()
      }
      setMessages((prev) => [...prev, userMessage])
      setIsLoading(true)

      try {
        // Call AI API
        const response = await sendAiChatMutation.mutateAsync(text.trim())

        // Add bot response
        const botMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          role: 'bot',
          content: response.text,
          relatedProducts: response.relatedProducts,
          timestamp: new Date()
        }
        setMessages((prev) => [...prev, botMessage])
      } catch (error) {
        // Add error message
        const errorMessage: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'bot',
          content: 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại sau.',
          timestamp: new Date()
        }
        setMessages((prev) => [...prev, errorMessage])
        console.error('AI chat error:', error)
      } finally {
        setIsLoading(false)
      }
    },
    [isLoading, sendAiChatMutation]
  )

  const clearMessages = useCallback(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'bot',
        content:
          'Xin chào! Tôi là NexCart AI Assistant. Tôi có thể giúp bạn tìm kiếm và tư vấn sản phẩm. Hãy hỏi tôi bất cứ điều gì! 🛍️',
        timestamp: new Date()
      }
    ])
  }, [])

  return {
    messages,
    isLoading,
    sendMessage,
    clearMessages
  }
}
