'use client'

import { useAuth } from '@clerk/nextjs'
import { MessageCircle, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/Button'
import {
  useCreateConversationMutation,
  useSendMessageMutation
} from '@/features/chat/queries'
import { cn } from '@/lib/utils'
import { useChatStore, MessageType } from '@/stores/useChatStore'

interface ChatNowButtonProps {
  shopId: number
  shopName?: string
  productId?: string
  productName?: string
  productImage?: string
  className?: string
  variant?: 'default' | 'outline' | 'ghost'
  size?: 'default' | 'sm' | 'lg' | 'icon'
  children?: React.ReactNode
}

/**
 * "Chat Now" button to start a conversation with a shop
 * Can optionally include product context
 */
export function ChatNowButton({
  shopId,
  shopName,
  productId,
  productName,
  productImage,
  className,
  variant = 'outline',
  size = 'default',
  children
}: ChatNowButtonProps) {
  const { isSignedIn } = useAuth()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const { openWidget, setActiveConversation, addConversation } = useChatStore()
  const createConversationMutation = useCreateConversationMutation()
  const sendMessageMutation = useSendMessageMutation()

  const handleClick = async () => {
    if (!isSignedIn) {
      // Redirect to sign in
      router.push(
        '/sign-in?redirect_url=' + encodeURIComponent(window.location.pathname)
      )
      return
    }

    setIsLoading(true)

    try {
      // Create or get existing conversation
      const conversation = await createConversationMutation.mutateAsync({
        shopId
      })

      if (!conversation) {
        toast.error('Không thể bắt đầu cuộc trò chuyện')
        return
      }

      // Add to store
      addConversation(conversation)
      setActiveConversation(conversation.id)

      // If product context is provided, send a product card message
      if (productId && productName) {
        await sendMessageMutation.mutateAsync({
          conversationId: conversation.id,
          input: {
            content: JSON.stringify({
              productId,
              productName,
              productImage: productImage || ''
            }),
            type: MessageType.PRODUCT_CARD
          }
        })

        // Also send a greeting message
        await sendMessageMutation.mutateAsync({
          conversationId: conversation.id,
          input: {
            content: `Xin chào, tôi quan tâm đến sản phẩm "${productName}". Bạn có thể cho tôi biết thêm thông tin không?`,
            type: MessageType.TEXT
          }
        })
      }

      // Open the chat widget
      openWidget()

      toast.success(`Đã mở chat với ${shopName || 'shop'}`)
    } catch (error) {
      console.error('Failed to start conversation:', error)
      toast.error('Không thể bắt đầu cuộc trò chuyện. Vui lòng thử lại.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={isLoading}
      className={cn('gap-2', className)}
    >
      {isLoading ? (
        <Loader2 className='h-4 w-4 animate-spin' />
      ) : (
        <MessageCircle className='h-4 w-4' />
      )}
      {children || 'Chat với shop'}
    </Button>
  )
}
