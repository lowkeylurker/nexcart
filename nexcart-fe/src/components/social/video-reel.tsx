'use client'

import { Heart, MessageCircle, Share2, Volume2, VolumeX } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface VideoReelData {
  id: string
  caption: string | null
  videoUrl: string
  thumbnailUrl: string
  duration: number
  viewCount: number
  createdAt: string
  user: {
    id: string
    name: string | null
    avatar: string | null
  }
  product: {
    id: number
    name: string
    slug: string
    thumbnailUrl: string
  }
  _count: {
    comments: number
  }
  likeCount: number
  isLiked: boolean
}

interface VideoReelProps {
  video: VideoReelData
  isVisible: boolean
  isMuted: boolean
  onToggleMute: () => void
  onLike: (videoId: string) => void
  onComment: (videoId: string) => void
  onShare: (videoId: string) => void
}

export function VideoReel({
  video,
  isVisible,
  isMuted,
  onToggleMute,
  onLike,
  onComment,
  onShare
}: VideoReelProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [likeCount, setLikeCount] = useState(video.likeCount)
  const [isLiked, setIsLiked] = useState(video.isLiked)

  // Handle play/pause based on visibility
  useEffect(() => {
    const videoElement = videoRef.current
    if (!videoElement) return

    if (isVisible) {
      videoElement.play().catch(() => {
        // Autoplay may be blocked, that's okay
      })
      setIsPlaying(true)
    } else {
      videoElement.pause()
      setIsPlaying(false)
    }
  }, [isVisible])

  // Handle mute state
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted
    }
  }, [isMuted])

  const handleVideoClick = useCallback(() => {
    const videoElement = videoRef.current
    if (!videoElement) return

    if (isPlaying) {
      videoElement.pause()
      setIsPlaying(false)
      setShowControls(true)
    } else {
      videoElement.play()
      setIsPlaying(true)
      // Hide controls after a delay when playing
      setTimeout(() => setShowControls(false), 2000)
    }
  }, [isPlaying])

  const handleLike = useCallback(() => {
    // Optimistic update
    setIsLiked((prev) => !prev)
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1))
    onLike(video.id)
  }, [video.id, isLiked, onLike])

  const formatCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`
    }
    return count.toString()
  }

  return (
    <div className='relative h-full w-full snap-start snap-always bg-black'>
      {/* Video */}
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumbnailUrl}
        className='h-full w-full object-contain'
        loop
        playsInline
        muted={isMuted}
        onClick={handleVideoClick}
      />

      {/* Play/Pause overlay */}
      {showControls && !isPlaying && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='rounded-full bg-black/50 p-4'>
            <svg
              className='h-12 w-12 text-white'
              fill='currentColor'
              viewBox='0 0 24 24'
            >
              <path d='M8 5v14l11-7z' />
            </svg>
          </div>
        </div>
      )}

      {/* Mute button */}
      <Button
        variant='ghost'
        size='icon'
        className='absolute top-4 right-4 rounded-full bg-black/50 text-white hover:bg-black/70'
        onClick={onToggleMute}
      >
        {isMuted ? (
          <VolumeX className='h-5 w-5' />
        ) : (
          <Volume2 className='h-5 w-5' />
        )}
      </Button>

      {/* Right side actions */}
      <div className='absolute right-4 bottom-32 flex flex-col items-center gap-6'>
        {/* User avatar */}
        <Link href={`/user/${video.user.id}`} className='relative'>
          <div className='h-12 w-12 overflow-hidden rounded-full border-2 border-white'>
            {video.user.avatar ? (
              <Image
                src={video.user.avatar}
                alt={video.user.name || 'User'}
                width={48}
                height={48}
                className='h-full w-full object-cover'
              />
            ) : (
              <div className='flex h-full w-full items-center justify-center bg-gray-500 text-white'>
                {video.user.name?.[0] || 'U'}
              </div>
            )}
          </div>
        </Link>

        {/* Like button */}
        <button
          onClick={handleLike}
          className='flex flex-col items-center gap-1'
        >
          <div
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full bg-black/50',
              isLiked && 'text-red-500'
            )}
          >
            <Heart className={cn('h-6 w-6', isLiked && 'fill-current')} />
          </div>
          <span className='text-xs font-semibold text-white'>
            {formatCount(likeCount)}
          </span>
        </button>

        {/* Comment button */}
        <button
          onClick={() => onComment(video.id)}
          className='flex flex-col items-center gap-1'
        >
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white'>
            <MessageCircle className='h-6 w-6' />
          </div>
          <span className='text-xs font-semibold text-white'>
            {formatCount(video._count.comments)}
          </span>
        </button>

        {/* Share button */}
        <button
          onClick={() => onShare(video.id)}
          className='flex flex-col items-center gap-1'
        >
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white'>
            <Share2 className='h-6 w-6' />
          </div>
          <span className='text-xs font-semibold text-white'>Share</span>
        </button>
      </div>

      {/* Bottom info */}
      <div className='absolute right-20 bottom-4 left-4 space-y-3'>
        {/* User name */}
        <Link
          href={`/user/${video.user.id}`}
          className='text-sm font-semibold text-white'
        >
          @{video.user.name || 'Anonymous'}
        </Link>

        {/* Caption */}
        {video.caption && (
          <p className='line-clamp-2 text-sm text-white'>{video.caption}</p>
        )}

        {/* Product link */}
        <Link
          href={`/products/${video.product.slug}`}
          className='flex items-center gap-2 rounded-lg bg-black/50 p-2'
        >
          <Image
            src={video.product.thumbnailUrl}
            alt={video.product.name}
            width={40}
            height={40}
            className='h-10 w-10 rounded object-cover'
          />
          <span className='line-clamp-1 flex-1 text-sm text-white'>
            {video.product.name}
          </span>
        </Link>
      </div>
    </div>
  )
}
