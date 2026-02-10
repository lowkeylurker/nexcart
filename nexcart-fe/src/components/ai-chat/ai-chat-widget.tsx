'use client'

import { Sparkles, X, Minus, Maximize2, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useAiChat } from '@/hooks/useAiChat'
import { cn } from '@/lib/utils'

import { AiChatInput } from './ai-chat-input'
import { AiMessageBubble } from './ai-message-bubble'

interface AiChatWidgetProps {
  className?: string
}

/**
 * Floating AI Chat Widget
 * Fixed position at bottom-right corner
 * Supports minimize/expand states
 */
export function AiChatWidget({ className }: AiChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { messages, isLoading, sendMessage, clearMessages } = useAiChat()

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className={cn('fixed right-4 bottom-4 z-50', className)}>
      {/* Chat window */}
      {isOpen && (
        <div
          className={cn(
            'bg-background mb-4 flex flex-col overflow-hidden rounded-xl border shadow-2xl transition-all',
            isMinimized ? 'h-14 w-[350px]' : 'h-[500px] w-[350px]'
          )}
        >
          {/* Header */}
          <div className='flex items-center justify-between bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3 text-white'>
            <div className='flex items-center gap-2'>
              <Sparkles className='h-5 w-5' />
              <h3 className='font-semibold'>NexCart AI</h3>
            </div>
            <div className='flex items-center gap-1'>
              <Button
                variant='ghost'
                size='icon'
                onClick={clearMessages}
                className='h-7 w-7 text-white hover:bg-white/20'
                title='Xóa lịch sử'
              >
                <RotateCcw className='h-4 w-4' />
              </Button>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setIsMinimized(!isMinimized)}
                className='h-7 w-7 text-white hover:bg-white/20'
              >
                {isMinimized ? (
                  <Maximize2 className='h-4 w-4' />
                ) : (
                  <Minus className='h-4 w-4' />
                )}
              </Button>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setIsOpen(false)}
                className='h-7 w-7 text-white hover:bg-white/20'
              >
                <X className='h-4 w-4' />
              </Button>
            </div>
          </div>

          {/* Messages area */}
          {!isMinimized && (
            <>
              <div className='flex-1 space-y-4 overflow-y-auto p-4'>
                {messages.map((message) => (
                  <AiMessageBubble key={message.id} message={message} />
                ))}

                {/* Typing indicator */}
                {isLoading && (
                  <div className='flex items-center gap-2'>
                    <div className='flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500'>
                      <span className='text-sm'>🤖</span>
                    </div>
                    <div className='bg-muted rounded-2xl px-4 py-2'>
                      <div className='flex space-x-1'>
                        <span
                          className='bg-muted-foreground h-2 w-2 animate-bounce rounded-full'
                          style={{ animationDelay: '0ms' }}
                        />
                        <span
                          className='bg-muted-foreground h-2 w-2 animate-bounce rounded-full'
                          style={{ animationDelay: '150ms' }}
                        />
                        <span
                          className='bg-muted-foreground h-2 w-2 animate-bounce rounded-full'
                          style={{ animationDelay: '300ms' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <AiChatInput onSend={sendMessage} isLoading={isLoading} />
            </>
          )}
        </div>
      )}

      {/* Toggle button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        size='icon'
        className='relative h-14 w-14 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg transition-transform hover:scale-105'
      >
        {isOpen ? (
          <X className='h-6 w-6 text-white' />
        ) : (
          <Sparkles className='h-6 w-6 text-white' />
        )}
      </Button>
    </div>
  )
}
