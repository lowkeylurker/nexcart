'use client'

import Image from 'next/image'
import Link from 'next/link'

import type { ChatMessage } from '@/hooks/useAiChat'
import { cn } from '@/lib/utils'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

interface AiMessageBubbleProps {
  message: ChatMessage
}

export function AiMessageBubble({ message }: AiMessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div
      className={cn(
        'flex w-full gap-2',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {/* Avatar */}
      {!isUser && (
        <div className='flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500'>
          <span className='text-sm'>🤖</span>
        </div>
      )}

      <div
        className={cn(
          'max-w-[80%] space-y-2',
          isUser ? 'items-end' : 'items-start'
        )}
      >
        {/* Message bubble */}
        <div
          className={cn(
            'rounded-2xl px-4 py-2',
            isUser ? 'bg-mainColor1-600 text-white' : 'bg-muted text-foreground'
          )}
        >
          <p className='text-sm break-words whitespace-pre-wrap'>
            {message.content}
          </p>
        </div>

        {/* Related products */}
        {message.relatedProducts && message.relatedProducts.length > 0 && (
          <div className='mt-2 space-y-2'>
            <p className='text-muted-foreground text-xs'>Sản phẩm liên quan:</p>
            <div className='flex flex-wrap gap-2'>
              {message.relatedProducts.slice(0, 3).map((product) => (
                <Link
                  key={product.id}
                  href={`/product/${product.slug || product.id}`}
                  className='bg-background flex items-center gap-2 rounded-lg p-2 shadow-sm transition-shadow hover:shadow-md'
                >
                  <Image
                    src={product.thumbnailUrl || DEFAULT_IMAGE_URL}
                    alt={product.name}
                    width={40}
                    height={40}
                    className='h-10 w-10 rounded object-cover'
                  />
                  <div className='max-w-[120px]'>
                    <p className='truncate text-xs font-medium'>
                      {product.name}
                    </p>
                    <p className='text-muted-foreground text-xs'>
                      {(product.similarity * 100).toFixed(0)}% phù hợp
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p
          className={cn(
            'text-muted-foreground text-[10px]',
            isUser ? 'text-right' : 'text-left'
          )}
        >
          {message.timestamp.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
    </div>
  )
}
