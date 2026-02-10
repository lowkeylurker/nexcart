'use client'

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query'
import axios from 'axios'
import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  CommentSheet,
  VideoReel,
  VideoReelData,
  VideoUpload
} from '@/components/social'
import { Button } from '@/components/ui/button'
import envConfig from '@/config'

interface VideoFeedResponse {
  items: VideoReelData[]
  nextCursor: string | null
  hasMore: boolean
}

export default function FeedPage() {
  const [isMuted, setIsMuted] = useState(true)
  const [visibleVideoIndex, setVisibleVideoIndex] = useState(0)
  const [commentTargetId, setCommentTargetId] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  // Fetch video feed
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ['video-feed'],
      queryFn: async ({ pageParam }) => {
        const response = await axios.get<VideoFeedResponse>(
          `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/feed`,
          {
            params: {
              cursor: pageParam || undefined,
              limit: 10,
              sortBy: 'newest'
            },
            withCredentials: true
          }
        )
        return response.data
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      initialPageParam: null as string | null
    })

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async (videoId: string) => {
      const response = await axios.post(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/react`,
        {
          targetId: videoId,
          targetType: 'VIDEO'
        },
        { withCredentials: true }
      )
      return response.data
    }
  })

  const videos = data?.pages.flatMap((page) => page.items) || []

  // Intersection Observer for detecting visible video
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            const index = parseInt(
              entry.target.getAttribute('data-index') || '0',
              10
            )
            setVisibleVideoIndex(index)
          }
        })
      },
      {
        root: container,
        threshold: 0.5
      }
    )

    const videoElements = container.querySelectorAll('[data-index]')
    videoElements.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [videos.length])

  // Infinite scroll - load more when near bottom
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container
      if (
        scrollHeight - scrollTop - clientHeight < 500 &&
        hasNextPage &&
        !isFetchingNextPage
      ) {
        fetchNextPage()
      }
    }

    container.addEventListener('scroll', handleScroll)
    return () => container.removeEventListener('scroll', handleScroll)
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const handleLike = useCallback(
    (videoId: string) => {
      likeMutation.mutate(videoId)
    },
    [likeMutation]
  )

  const handleComment = useCallback((videoId: string) => {
    setCommentTargetId(videoId)
  }, [])

  const handleShare = useCallback((videoId: string) => {
    // Copy link to clipboard
    const url = `${window.location.origin}/feed?v=${videoId}`
    navigator.clipboard.writeText(url)
    // Could show a toast notification here
  }, [])

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev)
  }, [])

  if (isLoading) {
    return (
      <div className='flex h-screen items-center justify-center bg-black'>
        <div className='h-8 w-8 animate-spin rounded-full border-4 border-white border-t-transparent' />
      </div>
    )
  }

  if (videos.length === 0) {
    return (
      <div className='flex h-screen flex-col items-center justify-center gap-4 bg-black text-white'>
        <p className='text-lg'>No videos yet</p>
        <Button onClick={() => setShowUpload(true)}>
          <Plus className='mr-2 h-4 w-4' />
          Create your first review
        </Button>
        <VideoUpload
          open={showUpload}
          onOpenChange={setShowUpload}
          onSuccess={() =>
            queryClient.invalidateQueries({ queryKey: ['video-feed'] })
          }
        />
      </div>
    )
  }

  return (
    <>
      {/* Feed container */}
      <div
        ref={containerRef}
        className='h-screen w-full snap-y snap-mandatory overflow-y-scroll bg-black'
      >
        {videos.map((video, index) => (
          <div
            key={video.id}
            data-index={index}
            className='h-screen w-full snap-start snap-always'
          >
            <VideoReel
              video={video}
              isVisible={index === visibleVideoIndex}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onLike={handleLike}
              onComment={handleComment}
              onShare={handleShare}
            />
          </div>
        ))}

        {/* Loading indicator */}
        {isFetchingNextPage && (
          <div className='flex h-20 items-center justify-center'>
            <div className='h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent' />
          </div>
        )}
      </div>

      {/* Create button */}
      <Button
        size='icon'
        className='fixed right-4 bottom-24 h-14 w-14 rounded-full shadow-lg'
        onClick={() => setShowUpload(true)}
      >
        <Plus className='h-6 w-6' />
      </Button>

      {/* Comment sheet */}
      <CommentSheet
        open={!!commentTargetId}
        onOpenChange={(open) => !open && setCommentTargetId(null)}
        targetId={commentTargetId || ''}
        targetType='VIDEO'
      />

      {/* Upload dialog */}
      <VideoUpload
        open={showUpload}
        onOpenChange={setShowUpload}
        onSuccess={() =>
          queryClient.invalidateQueries({ queryKey: ['video-feed'] })
        }
      />
    </>
  )
}
