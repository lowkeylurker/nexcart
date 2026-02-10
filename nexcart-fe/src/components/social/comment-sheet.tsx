'use client'

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query'
import axios from 'axios'
import { Loader2, Send, X } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import envConfig from '@/config'
import { cn } from '@/lib/utils'

interface CommentUser {
  id: string
  name: string | null
  avatar: string | null
}

interface Comment {
  id: string
  content: string
  parentId: string | null
  createdAt: string
  user: CommentUser
  likeCount: number
  isLiked: boolean
  replyCount: number
}

interface CommentsResponse {
  items: Comment[]
  total: number
}

interface CommentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetId: string
  targetType: 'VIDEO' | 'PRODUCT'
}

export function CommentSheet({
  open,
  onOpenChange,
  targetId,
  targetType
}: CommentSheetProps) {
  const [commentText, setCommentText] = useState('')
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null)
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set())
  const queryClient = useQueryClient()

  // Fetch comments
  const { data, isLoading } = useInfiniteQuery({
    queryKey: ['comments', targetId, targetType],
    queryFn: async ({ pageParam }) => {
      const response = await axios.get<CommentsResponse>(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/comments/${targetId}`,
        {
          params: {
            targetType,
            parentId: pageParam || undefined
          },
          withCredentials: true
        }
      )
      return response.data
    },
    getNextPageParam: () => undefined, // We don't paginate comments for now
    initialPageParam: null as string | null,
    enabled: open
  })

  // Post comment mutation
  const postComment = useMutation({
    mutationFn: async (content: string) => {
      const response = await axios.post(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/comments`,
        {
          targetId,
          targetType,
          content,
          parentId: replyingTo?.id || undefined
        },
        { withCredentials: true }
      )
      return response.data
    },
    onSuccess: () => {
      setCommentText('')
      setReplyingTo(null)
      queryClient.invalidateQueries({
        queryKey: ['comments', targetId, targetType]
      })
    }
  })

  // Like comment mutation
  const likeComment = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await axios.post(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/react`,
        {
          targetId: commentId,
          targetType: 'COMMENT'
        },
        { withCredentials: true }
      )
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['comments', targetId, targetType]
      })
    }
  })

  const handleSubmit = useCallback(() => {
    if (!commentText.trim()) return
    postComment.mutate(commentText.trim())
  }, [commentText, postComment])

  const handleReply = useCallback((comment: Comment) => {
    setReplyingTo(comment)
  }, [])

  const toggleReplies = useCallback((commentId: string) => {
    setExpandedReplies((prev) => {
      const next = new Set(prev)
      if (next.has(commentId)) {
        next.delete(commentId)
      } else {
        next.add(commentId)
      }
      return next
    })
  }, [])

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return 'just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`
    return `${Math.floor(diffInSeconds / 604800)}w`
  }

  const comments = data?.pages.flatMap((page) => page.items) || []

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='bottom' className='h-[70vh] rounded-t-xl p-0'>
        <SheetHeader className='border-b px-4 py-3'>
          <SheetTitle className='text-center'>
            {data?.pages[0]?.total || 0} Comments
          </SheetTitle>
        </SheetHeader>

        {/* Comments list */}
        <div className='flex-1 overflow-y-auto p-4'>
          {isLoading ? (
            <div className='flex items-center justify-center py-8'>
              <Loader2 className='h-6 w-6 animate-spin' />
            </div>
          ) : comments.length === 0 ? (
            <p className='text-muted-foreground py-8 text-center'>
              No comments yet. Be the first to comment!
            </p>
          ) : (
            <div className='space-y-4'>
              {comments.map((comment) => (
                <div key={comment.id} className='space-y-2'>
                  <CommentItem
                    comment={comment}
                    onLike={() => likeComment.mutate(comment.id)}
                    onReply={() => handleReply(comment)}
                    formatTimeAgo={formatTimeAgo}
                  />

                  {/* Replies toggle */}
                  {comment.replyCount > 0 && (
                    <button
                      onClick={() => toggleReplies(comment.id)}
                      className='text-muted-foreground hover:text-foreground ml-12 text-sm'
                    >
                      {expandedReplies.has(comment.id)
                        ? 'Hide replies'
                        : `View ${comment.replyCount} replies`}
                    </button>
                  )}

                  {/* Replies (simplified - would need separate query in production) */}
                  {expandedReplies.has(comment.id) && (
                    <div className='ml-12 space-y-2 border-l-2 pl-4'>
                      {/* Replies would be fetched here */}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comment input */}
        <div className='border-t p-4'>
          {replyingTo && (
            <div className='text-muted-foreground mb-2 flex items-center gap-2 text-sm'>
              <span>Replying to @{replyingTo.user.name}</span>
              <button onClick={() => setReplyingTo(null)}>
                <X className='h-4 w-4' />
              </button>
            </div>
          )}
          <div className='flex items-center gap-2'>
            <Input
              placeholder='Add a comment...'
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              className='flex-1'
            />
            <Button
              size='icon'
              onClick={handleSubmit}
              disabled={!commentText.trim() || postComment.isPending}
            >
              {postComment.isPending ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Send className='h-4 w-4' />
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

interface CommentItemProps {
  comment: Comment
  onLike: () => void
  onReply: () => void
  formatTimeAgo: (date: string) => string
}

function CommentItem({
  comment,
  onLike,
  onReply,
  formatTimeAgo
}: CommentItemProps) {
  const [isLiked, setIsLiked] = useState(comment.isLiked)
  const [likeCount, setLikeCount] = useState(comment.likeCount)

  const handleLike = useCallback(() => {
    setIsLiked((prev) => !prev)
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1))
    onLike()
  }, [isLiked, onLike])

  return (
    <div className='flex gap-3'>
      <div className='h-10 w-10 flex-shrink-0 overflow-hidden rounded-full'>
        {comment.user.avatar ? (
          <Image
            src={comment.user.avatar}
            alt={comment.user.name || 'User'}
            width={40}
            height={40}
            className='h-full w-full object-cover'
          />
        ) : (
          <div className='flex h-full w-full items-center justify-center bg-gray-200 text-gray-600'>
            {comment.user.name?.[0] || 'U'}
          </div>
        )}
      </div>

      <div className='flex-1'>
        <div className='flex items-center gap-2'>
          <span className='font-semibold'>
            {comment.user.name || 'Anonymous'}
          </span>
          <span className='text-muted-foreground text-xs'>
            {formatTimeAgo(comment.createdAt)}
          </span>
        </div>
        <p className='text-sm'>{comment.content}</p>
        <div className='text-muted-foreground mt-1 flex items-center gap-4 text-xs'>
          <button
            onClick={handleLike}
            className={cn(isLiked && 'text-red-500')}
          >
            {likeCount} likes
          </button>
          <button onClick={onReply}>Reply</button>
        </div>
      </div>
    </div>
  )
}
