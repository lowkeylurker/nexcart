'use client'

import { useAuth } from '@clerk/nextjs'
import { MessageCircle, X, Minus, Maximize2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useChat } from '@/hooks/useChat'
import { cn } from '@/lib/utils'

import { ChatWindow } from './chat-window'
import { ConversationList } from './conversation-list'

interface ChatWidgetProps {
  className?: string
}

/**
 * Floating chat widget for buyers - bottom-right corner
 * Shows conversation list or active chat window
 */
export function ChatWidget({ className }: ChatWidgetProps) {
  const { userId, isSignedIn } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)

  const {
    conversations,
    activeConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isSendingMessage,
    typingUsers,
    onlineUsers,
    totalUnreadCount,
    loadConversations,
    loadMessages,
    sendMessage,
    setActiveConversation,
    sendTypingIndicator
  } = useChat()

  // Load conversations when widget opens
  useEffect(() => {
    if (isOpen && isSignedIn) {
      loadConversations()
    }
  }, [isOpen, isSignedIn, loadConversations])

  // Load messages when conversation is selected
  useEffect(() => {
    if (activeConversation) {
      loadMessages(activeConversation.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation?.id, loadMessages])

  // Don't render if not signed in
  if (!isSignedIn) return null

  // Check if someone is typing in active conversation
  const isTyping = activeConversation
    ? typingUsers.has(activeConversation.id)
    : false

  return (
    <div className={cn('fixed right-4 bottom-4 z-50', className)}>
      {/* Chat popup */}
      {isOpen && (
        <div
          className={cn(
            'bg-background mb-4 flex flex-col overflow-hidden rounded-lg border shadow-lg transition-all',
            isMinimized ? 'h-14' : 'h-[500px] w-[380px]'
          )}
        >
          {/* Header */}
          <div className='bg-primary text-primary-foreground flex items-center justify-between border-b px-4 py-3'>
            <h3 className='font-semibold'>
              {activeConversation ? 'Tin nhắn' : 'Trò chuyện'}
            </h3>
            <div className='flex items-center gap-1'>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setIsMinimized(!isMinimized)}
                className='text-primary-foreground hover:bg-primary-foreground/20 h-7 w-7'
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
                onClick={() => {
                  setIsOpen(false)
                  setActiveConversation(null)
                }}
                className='text-primary-foreground hover:bg-primary-foreground/20 h-7 w-7'
              >
                <X className='h-4 w-4' />
              </Button>
            </div>
          </div>

          {/* Content */}
          {!isMinimized && (
            <div className='flex-1 overflow-hidden'>
              {activeConversation ? (
                <ChatWindow
                  conversation={activeConversation}
                  messages={messages}
                  currentUserId={userId || ''}
                  isLoading={isLoadingMessages}
                  isSending={isSendingMessage}
                  isTyping={isTyping}
                  onSendMessage={sendMessage}
                  onTyping={() => sendTypingIndicator(true)}
                  onBack={() => setActiveConversation(null)}
                  showBackButton
                  className='h-full'
                />
              ) : (
                <div className='h-full overflow-y-auto'>
                  <ConversationList
                    conversations={conversations}
                    activeConversationId={null}
                    onSelect={(id: string) => {
                      const conv = conversations.find((c) => c.id === id)
                      if (conv) setActiveConversation(conv)
                    }}
                    currentUserId={userId || ''}
                    isLoading={isLoadingConversations}
                    onlineUsers={onlineUsers}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Toggle button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        size='icon'
        className='relative h-14 w-14 rounded-full shadow-lg'
      >
        {isOpen ? (
          <X className='h-6 w-6' />
        ) : (
          <>
            <MessageCircle className='h-6 w-6' />
            {totalUnreadCount > 0 && (
              <span className='absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-medium text-white'>
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </span>
            )}
          </>
        )}
      </Button>
    </div>
  )
}
