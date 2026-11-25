'use client'

import EmojiPicker, { EmojiClickData } from 'emoji-picker-react'
import { Send, ImageIcon, Smile, ArrowLeft, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState, useCallback } from 'react'

import type { Message, Conversation } from '@/features/chat/chat.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

import { MessageBubble } from './message-bubble'

type MessageType = 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'

interface ChatWindowProps {
  conversation: Conversation | null
  messages: Message[]
  currentUserId: string
  isLoading?: boolean
  isSending?: boolean
  isTyping?: boolean
  onSendMessage: (content: string, type?: MessageType) => void
  onLoadMore?: () => void
  onTyping?: () => void
  onBack?: () => void
  hasMore?: boolean
  showBackButton?: boolean
  className?: string
  isSeller?: boolean
}

export function ChatWindow({
  conversation,
  messages,
  currentUserId,
  isLoading,
  isSending,
  isTyping,
  onSendMessage,
  onLoadMore,
  onTyping,
  onBack,
  hasMore,
  showBackButton = false,
  className,
  isSeller = false
}: ChatWindowProps) {
  const [inputValue, setInputValue] = useState('')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Scroll to bottom on new messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages.length, scrollToBottom])

  // Handle infinite scroll for loading more messages
  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container || !hasMore || isLoading) return

    // Load more when scrolled to top
    if (container.scrollTop === 0) {
      onLoadMore?.()
    }
  }, [hasMore, isLoading, onLoadMore])

  // Handle input change with typing indicator
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)

    // Send typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    onTyping?.()

    typingTimeoutRef.current = setTimeout(() => {
      // Typing stopped
    }, 2000)
  }

  // Handle send message
  const handleSend = () => {
    if (!inputValue.trim() || isSending) return

    onSendMessage(inputValue.trim())
    setInputValue('')
    setShowEmojiPicker(false)
    inputRef.current?.focus()
  }

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Handle emoji selection
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setInputValue((prev) => prev + emojiData.emoji)
    inputRef.current?.focus()
  }

  // Get other party info based on role
  const otherParty = isSeller
    ? {
        name:
          conversation?.buyer?.name ||
          conversation?.buyer?.user?.email?.split('@')[0] ||
          'Khách hàng',
        avatar: conversation?.buyer?.user?.avatar || DEFAULT_IMAGE_URL
      }
    : {
        name:
          conversation?.shop?.name ||
          conversation?.shop?.seller?.name ||
          'NexCart Badminton Official',
        avatar:
          conversation?.shop?.logoUrl ||
          conversation?.shop?.seller?.coverPhoto ||
          DEFAULT_IMAGE_URL
      }

  if (!conversation) {
    return (
      <div
        className={cn(
          'text-muted-foreground flex h-full flex-col items-center justify-center',
          className
        )}
      >
        <p>Chọn một cuộc trò chuyện để bắt đầu</p>
      </div>
    )
  }

  return (
    <div className={cn('flex h-full flex-col', className)}>
      {/* Header */}
      <div className='flex items-center gap-3 border-b px-4 py-3'>
        {showBackButton && (
          <Button variant='ghost' size='icon' onClick={onBack} className='mr-1'>
            <ArrowLeft className='h-5 w-5' />
          </Button>
        )}
        <Image
          src={otherParty.avatar}
          alt={otherParty.name}
          width={40}
          height={40}
          className='h-10 w-10 rounded-full object-cover'
        />
        <div className='min-w-0 flex-1'>
          <p className='truncate font-medium'>{otherParty.name}</p>
          {isTyping && (
            <p className='text-muted-foreground text-xs'>Đang nhập...</p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className='flex-1 space-y-4 overflow-y-auto p-4'
      >
        {isLoading && (
          <div className='flex justify-center py-4'>
            <Loader2 className='text-muted-foreground h-6 w-6 animate-spin' />
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isOwn={message.senderId === currentUserId}
            senderName={
              message.senderId === currentUserId ? 'Bạn' : otherParty.name
            }
            senderAvatar={
              message.senderId === currentUserId ? undefined : otherParty.avatar
            }
          />
        ))}

        {isTyping && (
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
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
            <span>{otherParty.name} đang nhập...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className='border-t p-4'>
        <div className='relative flex items-center gap-2'>
          <div className='relative'>
            <Button
              variant='ghost'
              size='icon'
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className='h-9 w-9'
            >
              <Smile className='h-5 w-5' />
            </Button>
            {showEmojiPicker && (
              <div className='absolute bottom-12 left-0 z-50'>
                <EmojiPicker onEmojiClick={handleEmojiClick} />
              </div>
            )}
          </div>

          <Button variant='ghost' size='icon' className='h-9 w-9'>
            <ImageIcon className='h-5 w-5' />
          </Button>

          <Input
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            placeholder='Nhập tin nhắn...'
            className='flex-1'
            disabled={isSending}
          />

          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || isSending}
            size='icon'
            className='h-9 w-9'
          >
            {isSending ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Send className='h-4 w-4' />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
