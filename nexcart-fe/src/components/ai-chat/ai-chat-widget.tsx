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
    messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  return (
    <div className={cn('pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end', className)}>
      {/* Chat window */}
      {isOpen && (
        <div
          className={cn(
            'bg-background pointer-events-auto mb-4 flex w-full max-w-[23rem] flex-col overflow-hidden rounded-panel border shadow-overlay',
            isMinimized ? 'h-14' : 'h-[min(500px,72svh)]'
          )}
        >
          {/* Header */}
          <div className='flex items-center justify-between bg-chrome px-4 py-3 text-on-chrome'>
            <div className='flex items-center gap-2'>
              <Sparkles className='h-5 w-5' />
              <h3 className='font-semibold'>NexCart AI</h3>
            </div>
            <div className='flex items-center gap-1'>
              <Button
                variant='ghost'
                size='icon'
                onClick={clearMessages}
                className='h-7 w-7 text-on-chrome hover:bg-on-chrome/20 hover:text-on-chrome'
                title='Xóa lịch sử'
              >
                <RotateCcw className='h-4 w-4' />
              </Button>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setIsMinimized(!isMinimized)}
                className='h-7 w-7 text-on-chrome hover:bg-on-chrome/20 hover:text-on-chrome'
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
                className='h-7 w-7 text-on-chrome hover:bg-on-chrome/20 hover:text-on-chrome'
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
                    <div className='flex h-8 w-8 items-center justify-center rounded-full bg-signal'>
                      <span className='text-sm'>🤖</span>
                    </div>
                    <div className='bg-muted rounded-2xl px-4 py-2'>
                      <span role='status' className='text-muted-ink text-sm'>Đang soạn tin…</span>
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
        aria-label={isOpen ? 'Đóng tư vấn NexCart AI' : 'Mở tư vấn NexCart AI'}
        aria-expanded={isOpen}
        className='pointer-events-auto relative h-14 w-14 rounded-full bg-chrome shadow-overlay transition-colors hover:bg-chrome/90'
      >
        {isOpen ? (
          <X className='h-6 w-6 text-on-chrome' />
        ) : (
          <Sparkles className='h-6 w-6 text-on-chrome' />
        )}
      </Button>
    </div>
  )
}
