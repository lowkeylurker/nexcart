'use client'

import { useAuth } from '@clerk/nextjs'
import { MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ChatWindow } from '@/components/features/chat/chat-window'
import { SellerConversationList } from '@/components/features/chat/conversation-list'
import { useChat } from '@/hooks/useChat'
import { cn } from '@/lib/utils'

export default function SellerChatPage() {
  const { userId, isSignedIn } = useAuth()
  const [showMobileList, setShowMobileList] = useState(true)

  const {
    conversations,
    activeConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isSendingMessage,
    typingUsers,
    onlineUsers,
    loadConversations,
    loadMessages,
    sendMessage,
    setActiveConversation,
    sendTypingIndicator
  } = useChat()

  // Load conversations on mount
  useEffect(() => {
    if (isSignedIn) {
      loadConversations()
    }
  }, [isSignedIn, loadConversations])

  // Load messages when conversation is selected
  useEffect(() => {
    if (activeConversation) {
      loadMessages(activeConversation.id)
      setShowMobileList(false)
    }
  }, [activeConversation?.id, loadMessages])

  // Check if someone is typing in active conversation
  const isTyping = activeConversation
    ? typingUsers.has(activeConversation.id)
    : false

  if (!isSignedIn) {
    return (
      <div className='flex h-[calc(100vh-80px)] items-center justify-center'>
        <p className='text-muted-foreground'>
          Vui lòng đăng nhập để sử dụng chat
        </p>
      </div>
    )
  }

  return (
    <div className='bg-background flex h-[calc(100vh-80px)] overflow-hidden rounded-lg border shadow-sm'>
      {/* Conversation list - sidebar */}
      <div
        className={cn(
          'w-full flex-shrink-0 border-r md:w-80 lg:w-96',
          !showMobileList && 'hidden md:block'
        )}
      >
        <div className='flex h-14 items-center border-b px-4'>
          <MessageCircle className='mr-2 h-5 w-5' />
          <h1 className='font-semibold'>Tin nhắn từ khách hàng</h1>
        </div>
        <div className='h-[calc(100%-56px)] overflow-y-auto'>
          <SellerConversationList
            conversations={conversations}
            activeConversationId={activeConversation?.id || null}
            onSelect={(id) => {
              const conv = conversations.find((c) => c.id === id)
              if (conv) setActiveConversation(conv)
            }}
            isLoading={isLoadingConversations}
            onlineUsers={onlineUsers}
          />
        </div>
      </div>

      {/* Chat window - main area */}
      <div className={cn('flex-1', showMobileList && 'hidden md:block')}>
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
            onBack={() => {
              setActiveConversation(null)
              setShowMobileList(true)
            }}
            showBackButton
            className='h-full md:[&>div:first-child>button]:hidden'
            isSeller
          />
        ) : (
          <div className='text-muted-foreground flex h-full flex-col items-center justify-center'>
            <MessageCircle className='mb-4 h-16 w-16 opacity-50' />
            <p className='text-lg'>Chọn một cuộc trò chuyện</p>
            <p className='text-sm'>để bắt đầu hỗ trợ khách hàng</p>
          </div>
        )}
      </div>
    </div>
  )
}
