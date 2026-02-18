'use client'

import { format, isToday, isYesterday } from 'date-fns'
import { vi } from 'date-fns/locale'
import Image from 'next/image'
import Link from 'next/link'

import type { Message } from '@/features/chat/chat.service'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export interface MessageBubbleProps {
  message: Message
  isOwn?: boolean
  isMe?: boolean // alias for isOwn
  showAvatar?: boolean
  showTime?: boolean
  senderName?: string
  senderAvatar?: string
}

export function MessageBubble({
  message,
  isOwn,
  isMe: isOwnAlias,
  showAvatar = true,
  showTime = true,
  senderName,
  senderAvatar
}: MessageBubbleProps) {
  // Support both isOwn and isCurrentUser props
  const isCurrentUser = isOwn ?? isOwnAlias ?? false
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    if (isToday(date)) {
      return format(date, 'HH:mm')
    } else if (isYesterday(date)) {
      return 'Hôm qua ' + format(date, 'HH:mm')
    }
    return format(date, 'dd/MM HH:mm', { locale: vi })
  }

  // Render product card if type is PRODUCT_CARD
  if (message.type === 'PRODUCT_CARD' && message.metadata) {
    const product = message.metadata as {
      productId?: string
      productName?: string
      productImage?: string
      productPrice?: number
    }

    return (
      <div
        className={cn(
          'flex items-end gap-2',
          isCurrentUser && 'flex-row-reverse'
        )}
      >
        {showAvatar && !isCurrentUser && (
          <Image
            src={message.sender?.avatar || DEFAULT_IMAGE_URL}
            alt='Avatar'
            width={32}
            height={32}
            className='h-8 w-8 rounded-full'
          />
        )}
        <div
          className={cn(
            'max-w-[70%] rounded-2xl p-3',
            isCurrentUser ? 'bg-mainColor1-600 text-white' : 'bg-muted'
          )}
        >
          <Link
            href={`/product/${product.productId}`}
            className='block hover:opacity-80'
          >
            <div className='flex gap-3'>
              {product.productImage && (
                <Image
                  src={product.productImage}
                  alt={product.productName || 'Product'}
                  width={60}
                  height={60}
                  className='h-15 w-15 rounded object-cover'
                />
              )}
              <div className='flex-1'>
                <p className='line-clamp-2 text-sm font-medium'>
                  {product.productName}
                </p>
                {product.productPrice && (
                  <p className='text-sm font-semibold text-red-500'>
                    {product.productPrice.toLocaleString()}đ
                  </p>
                )}
              </div>
            </div>
          </Link>
          {message.content && <p className='mt-2 text-sm'>{message.content}</p>}
          {showTime && (
            <p
              className={cn(
                'mt-1 text-[10px]',
                isCurrentUser ? 'text-white/70' : 'text-muted-foreground'
              )}
            >
              {formatTime(message.createdAt)}
            </p>
          )}
        </div>
      </div>
    )
  }

  // Render image message
  if (message.type === 'IMAGE') {
    return (
      <div
        className={cn(
          'flex items-end gap-2',
          isCurrentUser && 'flex-row-reverse'
        )}
      >
        {showAvatar && !isCurrentUser && (
          <Image
            src={message.sender?.avatar || DEFAULT_IMAGE_URL}
            alt='Avatar'
            width={32}
            height={32}
            className='h-8 w-8 rounded-full'
          />
        )}
        <div className='max-w-[70%]'>
          <Image
            src={message.content}
            alt='Shared image'
            width={200}
            height={200}
            className='max-h-[200px] w-auto rounded-lg object-cover'
          />
          {showTime && (
            <p
              className={cn(
                'mt-1 text-[10px]',
                isCurrentUser
                  ? 'text-muted-foreground text-right'
                  : 'text-muted-foreground'
              )}
            >
              {formatTime(message.createdAt)}
            </p>
          )}
        </div>
      </div>
    )
  }

  // Render text message (default)
  return (
    <div
      className={cn(
        'flex items-end gap-2',
        isCurrentUser && 'flex-row-reverse'
      )}
    >
      {showAvatar && !isCurrentUser && (
        <Image
          src={message.sender?.avatar || DEFAULT_IMAGE_URL}
          alt='Avatar'
          width={32}
          height={32}
          className='h-8 w-8 rounded-full'
        />
      )}
      <div
        className={cn(
          'max-w-[70%] rounded-2xl px-4 py-2',
          isCurrentUser ? 'bg-mainColor1-600 text-white' : 'bg-muted'
        )}
      >
        <p className='text-sm break-words whitespace-pre-wrap'>
          {message.content}
        </p>
        {showTime && (
          <p
            className={cn(
              'mt-1 text-[10px]',
              isCurrentUser ? 'text-white/70' : 'text-muted-foreground'
            )}
          >
            {formatTime(message.createdAt)}
          </p>
        )}
      </div>
    </div>
  )
}
