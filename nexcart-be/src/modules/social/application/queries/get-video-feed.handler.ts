import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { GetVideoFeedQuery } from './get-video-feed.query'

export interface VideoFeedItem {
  id: string
  caption: string | null
  videoUrl: string
  thumbnailUrl: string
  duration: number
  viewCount: number
  createdAt: Date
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

export interface VideoFeedResponse {
  items: VideoFeedItem[]
  nextCursor: string | null
  hasMore: boolean
}

@QueryHandler(GetVideoFeedQuery)
export class GetVideoFeedHandler
  implements IQueryHandler<GetVideoFeedQuery, VideoFeedResponse>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetVideoFeedQuery): Promise<VideoFeedResponse> {
    const { cursor, limit, sortBy, userId } = query

    const whereClause = {
      status: 'PUBLISHED' as const,
      ...(cursor && { createdAt: { lt: new Date(cursor) } })
    }

    const orderByClause =
      sortBy === 'views'
        ? [{ viewCount: 'desc' as const }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }]

    const videos = await this.prisma.videoReview.findMany({
      where: whereClause,
      orderBy: orderByClause,
      take: limit + 1,
      select: {
        id: true,
        caption: true,
        videoUrl: true,
        thumbnailUrl: true,
        duration: true,
        viewCount: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            thumbnailUrl: true
          }
        },
        _count: {
          select: {
            comments: true
          }
        }
      }
    })

    const hasMore = videos.length > limit
    const items = hasMore ? videos.slice(0, -1) : videos

    // Get like counts and user like status for all videos
    const videoIds = items.map((v) => v.id)

    const [likeCounts, userLikes] = await Promise.all([
      this.prisma.reaction.groupBy({
        by: ['targetId'],
        where: {
          targetId: { in: videoIds },
          targetType: 'VIDEO'
        },
        _count: true
      }),
      userId
        ? this.prisma.reaction.findMany({
            where: {
              userId,
              targetId: { in: videoIds },
              targetType: 'VIDEO'
            },
            select: { targetId: true }
          })
        : Promise.resolve([])
    ])

    const likeCountMap = new Map(likeCounts.map((l) => [l.targetId, l._count]))
    const userLikeSet = new Set(userLikes.map((l) => l.targetId))

    const enrichedItems: VideoFeedItem[] = items.map((video) => ({
      ...video,
      likeCount: likeCountMap.get(video.id) || 0,
      isLiked: userLikeSet.has(video.id)
    }))

    return {
      items: enrichedItems,
      nextCursor: hasMore
        ? items[items.length - 1].createdAt.toISOString()
        : null,
      hasMore
    }
  }
}
