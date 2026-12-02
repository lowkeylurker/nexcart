'use client'

import { useAuth } from '@clerk/nextjs'
import { MessageCircle, X, Minus, Maximize2 } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { useStoreProfileQuery } from '@/features/shop/queries'
import { useChat } from '@/hooks/useChat'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { cn } from '@/lib/utils'

import { ChatWindow } from './chat-window'
import { ConversationList } from './conversation-list'

interface ChatWidgetProps {
  className?: string
}

/**
 * Floating shop support chat widget for buyers (synced with useChatStore).
 */
export function ChatWidget({ className }: ChatWidgetProps) {
  const { userId, isSignedIn } = useAuth()
  const { currentUser } = useCurrentUser()
  const { data: storeProfile } = useStoreProfileQuery()

  const {
    conversations,
    activeConversation,
    messages,
    isWidgetOpen,
    isMinimized,
    isLoadingConversations,
    isLoadingMessages,
    isSendingMessage,
    typingUsers,
    onlineUsers,
    totalUnreadCount,
    openWidget,
    closeWidget,
    minimizeWidget,
    toggleWidget,
    loadConversations,
    loadMessages,
    sendMessage,
    startConversation,
    setActiveConversation,
    sendTypingIndicator
  } = useChat()

  useEffect(() => {
    if (isWidgetOpen && isSignedIn) {
      loadConversations()
    }
  }, [isWidgetOpen, isSignedIn, loadConversations])

  useEffect(() => {
    if (activeConversation) {
      loadMessages(activeConversation.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation?.id, loadMessages])

  if (!isSignedIn) return null

  const resolvedUserId = currentUser?.id || userId || ''
  const isTyping = activeConversation
    ? typingUsers.has(activeConversation.id)
    : false

  return (
    <div className={cn('pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-end', className)}>
      {isWidgetOpen && (
        <div
          className={cn(
            'bg-background pointer-events-auto mb-4 flex w-full max-w-[23rem] flex-col overflow-hidden rounded-panel border shadow-overlay',
            isMinimized ? 'h-14' : 'h-[min(480px,65svh)]'
          )}
        >
          <div className='bg-chrome text-on-chrome flex items-center justify-between border-b px-4 py-3'>
            <h3 className='font-display-sport text-base tracking-wide'>
              {activeConversation
                ? 'Chat với NexCart Badminton'
                : 'Hỗ trợ khách hàng'}
            </h3>
            <div className='flex items-center gap-1'>
              <Button
                variant='ghost'
                size='icon'
                onClick={minimizeWidget}
                className='text-on-chrome hover:bg-on-chrome/20 hover:text-on-chrome h-7 w-7'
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
                  closeWidget()
                  setActiveConversation(null)
                }}
                className='text-on-chrome hover:bg-on-chrome/20 hover:text-on-chrome h-7 w-7'
              >
                <X className='h-4 w-4' />
              </Button>
            </div>
          </div>

          {!isMinimized && (
            <div className='flex-1 overflow-hidden'>
              {activeConversation ? (
                <ChatWindow
                  conversation={activeConversation}
                  messages={messages}
                  currentUserId={resolvedUserId}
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
                <div className='flex h-full flex-col overflow-y-auto'>
                  {conversations.length === 0 && !isLoadingConversations && (
                    <div className='border-b p-4 text-center'>
                      <p className='text-muted-ink mb-3 text-xs'>
                        Cần tư vấn thông số vợt, mức căng hoặc kiểm tra đơn
                        hàng?
                      </p>
                      <Button
                        size='sm'
                        onClick={() =>
                          startConversation(storeProfile?.id ?? 1)
                        }
                      >
                        <MessageCircle className='mr-1.5 h-4 w-4' />
                        Nhắn tin với cửa hàng
                      </Button>
                    </div>
                  )}
                  <ConversationList
                    conversations={conversations}
                    activeConversationId={null}
                    onSelect={(id: string) => {
                      const conv = conversations.find((c) => c.id === id)
                      if (conv) setActiveConversation(conv)
                    }}
                    currentUserId={resolvedUserId}
                    isLoading={isLoadingConversations}
                    onlineUsers={onlineUsers}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Button
        onClick={() => (isWidgetOpen ? toggleWidget() : openWidget())}
        size='icon'
        title='Chat trực tiếp với cửa hàng'
        className='bg-chrome text-signal hover:bg-chrome/90 pointer-events-auto relative h-14 w-14 rounded-full shadow-overlay'
      >
        {isWidgetOpen ? (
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
