'use client'

import { format } from 'date-fns'
import {
  Calendar,
  MessageCircle,
  Package,
  Plus,
  Star,
  Timer,
  UserRoundPlus
} from 'lucide-react'
import Image from 'next/image'
import { FaStar } from 'react-icons/fa'

import ChatBox from '@/components/features/chat/chatbox'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { User } from '@/types/entities/user'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

interface ShopStats {
  rating: number
  totalRatings: number
  followerCount: number
  productCount: number
  responseRate: number
  responseTime: string
  joinDate: Date
}

interface ShopHeaderProps {
  seller: User['seller'] | null
  user?: Pick<User, 'id' | 'email' | 'avatar'>
  stats?: ShopStats
  coverImage?: string
  isFollowing?: boolean
  onFollow?: () => void
}

export function ShopHeader({
  seller,
  user,
  stats,
  coverImage,
  isFollowing = false,
  onFollow
}: ShopHeaderProps) {
  const displayName: string = seller?.name || 'Shop'
  const avatar = user?.avatar || DEFAULT_IMAGE_URL
  const joinYear = seller?.founded_date
    ? format(new Date(seller.founded_date), 'yyyy')
    : 'N/A'

  return (
    <div className='relative overflow-hidden rounded-xl'>
      {/* Cover Image */}
      <div className='from-mainColor1-600 to-mainColor1-800 relative h-48 w-full bg-gradient-to-r'>
        {coverImage && (
          <Image
            src={coverImage}
            alt='Shop Cover'
            fill
            className='object-cover'
            priority
          />
        )}
        {/* Overlay for better text visibility */}
        <div className='absolute inset-0 bg-black/30' />
      </div>

      {/* Profile Section */}
      <div className='dark:bg-mainColor1-200/50 bg-mainColor1-800/90 relative'>
        {/* Avatar positioned to overlap cover */}
        <div className='absolute -top-16 left-6'>
          <div className='relative'>
            <Image
              src={avatar}
              alt={displayName}
              width={128}
              height={128}
              className='h-32 w-32 rounded-full border-4 border-white object-cover shadow-lg'
            />
            {/* Online indicator */}
            <span className='absolute right-2 bottom-2 h-4 w-4 rounded-full border-2 border-white bg-green-500' />
          </div>
        </div>

        {/* Shop Info */}
        <div className='flex items-start justify-between px-6 pt-20 pb-4'>
          <div className='flex-1'>
            {/* Name and Verification */}
            <div className='flex items-center gap-2'>
              <h1 className='text-2xl font-bold text-white'>{displayName}</h1>
              {/* Could add verification badge here */}
            </div>

            {/* Stats Row */}
            <div className='mt-3 flex flex-wrap items-center gap-4 text-sm text-white/90'>
              <div className='flex items-center gap-1.5'>
                <FaStar className='text-yellow-400' size={16} />
                <span className='font-medium'>
                  {stats?.rating?.toFixed(1) || '0.0'}
                </span>
                <span className='text-white/70'>
                  ({stats?.totalRatings?.toLocaleString() || 0} đánh giá)
                </span>
              </div>

              <Separator orientation='vertical' className='h-4 bg-white/40' />

              <div className='flex items-center gap-1.5'>
                <UserRoundPlus size={16} />
                <span>
                  {stats?.followerCount
                    ? stats.followerCount >= 1000
                      ? `${(stats.followerCount / 1000).toFixed(1)}k`
                      : stats.followerCount
                    : 0}{' '}
                  người theo dõi
                </span>
              </div>

              <Separator orientation='vertical' className='h-4 bg-white/40' />

              <div className='flex items-center gap-1.5'>
                <Package size={16} />
                <span>{stats?.productCount || 0} sản phẩm</span>
              </div>
            </div>

            {/* Additional Stats */}
            <div className='mt-3 flex flex-wrap items-center gap-4 text-sm text-white/80'>
              <div className='flex items-center gap-1.5'>
                <Timer size={14} />
                <span>Phản hồi trong {stats?.responseTime || 'vài phút'}</span>
              </div>
              <div className='flex items-center gap-1.5'>
                <Star size={14} />
                <span>Tỉ lệ phản hồi: {stats?.responseRate || 0}%</span>
              </div>
              <div className='flex items-center gap-1.5'>
                <Calendar size={14} />
                <span>Tham gia từ {joinYear}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className='flex items-center gap-3'>
            <Button
              variant={isFollowing ? 'outline' : 'default'}
              className={`flex items-center gap-2 ${
                isFollowing
                  ? 'border-white/50 text-white hover:bg-white/10'
                  : 'text-mainColor1-800 bg-white hover:bg-white/90'
              }`}
              onClick={onFollow}
            >
              <Plus size={18} />
              <span>{isFollowing ? 'Đang theo dõi' : 'Theo dõi'}</span>
            </Button>

            <ChatBox className='border-white/50 bg-transparent text-white hover:bg-white/10'>
              <MessageCircle size={18} />
              <span>Chat ngay</span>
            </ChatBox>
          </div>
        </div>
      </div>
    </div>
  )
}
