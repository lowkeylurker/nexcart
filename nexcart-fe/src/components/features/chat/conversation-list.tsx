'use client'

import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import Image from 'next/image'

import type { Conversation } from '@/features/chat/chat.service'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

interface ConversationListProps {
  conversations: Conversation[]
  activeConversationId: string | null
  onSelect: (conversationId: string) => void
  currentUserId?: string
  isLoading?: boolean
  onlineUsers?: Set<string>
}

export function ConversationList({
  conversations,
  activeConversationId,
  onSelect,
  isLoading,
  onlineUsers = new Set()
}: ConversationListProps) {
  if (isLoading) {
    return (
      <div className='space-y-2 p-2'>
        {[1, 2, 3].map((i) => (
          <div key={i} className='flex animate-pulse items-center gap-3 p-3'>
            <div className='bg-muted h-12 w-12 rounded-full' />
            <div className='flex-1 space-y-2'>
              <div className='bg-muted h-4 w-24 rounded' />
              <div className='bg-muted h-3 w-32 rounded' />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className='text-muted-foreground flex h-40 flex-col items-center justify-center'>
        <p className='text-sm'>Chưa có cuộc trò chuyện nào</p>
      </div>
    )
  }

  return (
    <div className='divide-y'>
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeConversationId
        const otherParty = conversation.shop
        const shopName =
          otherParty?.name ||
          otherParty?.seller?.name ||
          'NexCart Badminton Official'
        const shopAvatar =
          otherParty?.logoUrl ||
          otherParty?.seller?.coverPhoto ||
          DEFAULT_IMAGE_URL
        const isOnline = otherParty?.seller?.id
          ? onlineUsers.has(otherParty.seller.id)
          : false

        return (
          <button
            key={conversation.id}
            onClick={() => onSelect(conversation.id)}
            className={cn(
              'hover:bg-muted/50 flex w-full items-center gap-3 p-3 text-left transition-colors',
              isActive && 'bg-muted'
            )}
          >
            {/* Avatar with online indicator */}
            <div className='relative'>
              <Image
                src={shopAvatar}
                alt={shopName}
                width={48}
                height={48}
                className='h-12 w-12 rounded-full object-cover'
              />
              {isOnline && (
                <span className='border-background absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 bg-green-500' />
              )}
            </div>

            {/* Content */}
            <div className='min-w-0 flex-1'>
              <div className='flex items-center justify-between'>
                <p className='truncate font-medium'>{shopName}</p>
                <span className='text-muted-foreground text-xs'>
                  {formatDistanceToNow(new Date(conversation.lastMessageAt), {
                    addSuffix: true,
                    locale: vi
                  })}
                </span>
              </div>
              <div className='flex items-center justify-between'>
                <p className='text-muted-foreground truncate text-sm'>
                  {conversation.lastMessageSnippet || 'Chưa có tin nhắn'}
                </p>
                {(conversation.unreadCount || 0) > 0 && (
                  <span className='ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white'>
                    {conversation.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

interface SellerConversationListProps {
  conversations: Conversation[]
  activeConversationId: string | null
  onSelect: (conversationId: string) => void
  isLoading?: boolean
  onlineUsers?: Set<string>
}

/**
 * Conversation list for seller - shows buyers instead of shops
 */
export function SellerConversationList({
  conversations,
  activeConversationId,
  onSelect,
  isLoading,
  onlineUsers = new Set()
}: SellerConversationListProps) {
  if (isLoading) {
    return (
      <div className='space-y-2 p-2'>
        {[1, 2, 3].map((i) => (
          <div key={i} className='flex animate-pulse items-center gap-3 p-3'>
            <div className='bg-muted h-12 w-12 rounded-full' />
            <div className='flex-1 space-y-2'>
              <div className='bg-muted h-4 w-24 rounded' />
              <div className='bg-muted h-3 w-32 rounded' />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className='text-muted-foreground flex h-40 flex-col items-center justify-center'>
        <p className='text-sm'>Chưa có khách hàng nào liên hệ</p>
      </div>
    )
  }

  return (
    <div className='divide-y'>
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeConversationId
        const buyer = conversation.buyer
        const isOnline = onlineUsers.has(buyer.user.id)

        return (
          <button
            key={conversation.id}
            onClick={() => onSelect(conversation.id)}
            className={cn(
              'hover:bg-muted/50 flex w-full items-center gap-3 p-3 text-left transition-colors',
              isActive && 'bg-muted'
            )}
          >
            {/* Avatar with online indicator */}
            <div className='relative'>
              <Image
                src={buyer.user.avatar || DEFAULT_IMAGE_URL}
                alt={buyer.name || buyer.user.email}
                width={48}
                height={48}
                className='h-12 w-12 rounded-full object-cover'
              />
              {isOnline && (
                <span className='border-background absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 bg-green-500' />
              )}
            </div>

            {/* Content */}
            <div className='min-w-0 flex-1'>
              <div className='flex items-center justify-between'>
                <p className='truncate font-medium'>
                  {buyer.name || buyer.user.email.split('@')[0]}
                </p>
                <span className='text-muted-foreground text-xs'>
                  {formatDistanceToNow(new Date(conversation.lastMessageAt), {
                    addSuffix: true,
                    locale: vi
                  })}
                </span>
              </div>
              <div className='flex items-center justify-between'>
                <p className='text-muted-foreground truncate text-sm'>
                  {conversation.lastMessageSnippet || 'Chưa có tin nhắn'}
                </p>
                {(conversation.unreadCount || 0) > 0 && (
                  <span className='ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white'>
                    {conversation.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
