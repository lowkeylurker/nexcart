'use client'

import { format } from 'date-fns'
import {
  Box,
  CalendarCheck,
  Globe,
  MessageCircle,
  Star,
  Store,
  UserPlus
} from 'lucide-react'
import {
  FaStar,
  FaFacebook,
  FaInstagram,
  FaTiktok,
  FaYoutube
} from 'react-icons/fa'

import { Separator } from '@/components/ui/separator'
import { User } from '@/types/entities/user'

interface ShopStats {
  rating: number
  totalRatings: number
  followerCount: number
  productCount: number
  responseRate: number
  responseTime: string
  joinDate: Date
}

interface ShopAboutTabProps {
  seller: User['seller'] | null
  stats?: ShopStats
}

const SOCIAL_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; size?: number }>
> = {
  facebook: FaFacebook,
  instagram: FaInstagram,
  tiktok: FaTiktok,
  youtube: FaYoutube,
  website: Globe
}

export function ShopAboutTab({ seller, stats }: ShopAboutTabProps) {
  // Build social links from individual fields
  const socialLinks = seller
    ? {
        facebook: seller.facebook_link,
        instagram: seller.instagram_link,
        twitter: seller.twitter_link
      }
    : undefined

  return (
    <div className='space-y-6'>
      {/* Stats Card */}
      <div className='bg-section rounded-xl p-6'>
        <h3 className='mb-6 text-lg font-semibold'>Thống kê cửa hàng</h3>

        <div className='grid gap-6 md:grid-cols-2'>
          {/* Left: Percentages */}
          <div className='flex items-center justify-around'>
            <div className='flex flex-col items-center gap-2'>
              <span className='text-muted-foreground text-sm'>Tỉ lệ hủy</span>
              <span className='text-3xl font-bold text-green-500'>0%</span>
            </div>
            <Separator orientation='vertical' className='h-16' />
            <div className='flex flex-col items-center gap-2'>
              <span className='text-muted-foreground text-sm'>
                Tỉ lệ thành công
              </span>
              <span className='text-3xl font-bold text-green-500'>98%</span>
            </div>
            <Separator orientation='vertical' className='h-16' />
            <div className='flex flex-col items-center gap-2'>
              <span className='text-muted-foreground text-sm'>Phản hồi</span>
              <span className='text-3xl font-bold text-green-500'>
                {stats?.responseRate || 0}%
              </span>
            </div>
          </div>

          {/* Right: Details */}
          <div className='space-y-4'>
            <DetailRow
              icon={<CalendarCheck className='h-5 w-5' />}
              label='Thành viên từ năm'
              value={
                seller?.founded_date
                  ? format(new Date(seller.founded_date), 'yyyy')
                  : 'N/A'
              }
            />
            <DetailRow
              icon={<Box className='h-5 w-5' />}
              label='Sản phẩm'
              value={stats?.productCount?.toLocaleString() || '0'}
            />
            <DetailRow
              icon={<Star className='h-5 w-5' />}
              label='Đánh giá'
              value={
                <span className='flex items-center gap-1'>
                  {stats?.rating?.toFixed(1) || '0.0'} / 5
                  <FaStar className='text-yellow-400' size={14} />
                  <span className='text-muted-foreground'>
                    ({stats?.totalRatings?.toLocaleString() || 0})
                  </span>
                </span>
              }
            />
            <DetailRow
              icon={<UserPlus className='h-5 w-5' />}
              label='Người theo dõi'
              value={stats?.followerCount?.toLocaleString() || '0'}
            />
            <DetailRow
              icon={<MessageCircle className='h-5 w-5' />}
              label='Thời gian phản hồi'
              value={stats?.responseTime || 'Chưa có dữ liệu'}
            />
          </div>
        </div>
      </div>

      {/* Description Card */}
      {seller?.description && (
        <div className='bg-section rounded-xl p-6'>
          <h3 className='mb-4 flex items-center gap-2 text-lg font-semibold'>
            <Store className='h-5 w-5' />
            Mô tả cửa hàng
          </h3>
          <p className='text-muted-foreground whitespace-pre-line'>
            {seller.description}
          </p>
        </div>
      )}

      {/* Social Links */}
      {socialLinks && Object.keys(socialLinks).length > 0 && (
        <div className='bg-section rounded-xl p-6'>
          <h3 className='mb-4 text-lg font-semibold'>Liên kết mạng xã hội</h3>
          <div className='flex flex-wrap gap-4'>
            {Object.entries(socialLinks).map(([platform, url]) => {
              if (!url) return null
              const Icon = SOCIAL_ICONS[platform.toLowerCase()] || Globe
              return (
                <a
                  key={platform}
                  href={url}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='bg-muted hover:bg-muted/80 flex items-center gap-2 rounded-lg px-4 py-2 transition-colors'
                >
                  <Icon className='h-5 w-5' />
                  <span className='capitalize'>{platform}</span>
                </a>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function DetailRow({
  icon,
  label,
  value
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) {
  return (
    <div className='flex items-center'>
      <div className='text-muted-foreground flex w-[45%] items-center gap-2'>
        {icon}
        <span>{label}</span>
      </div>
      <div className='flex-1'>{value}</div>
    </div>
  )
}
