import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { GetCommentsQuery } from './get-comments.query'

export interface CommentItem {
  id: string
  content: string
  parentId: string | null
  createdAt: Date
  user: {
    id: string
    name: string | null
    avatar: string | null
  }
  likeCount: number
  isLiked: boolean
  replyCount: number
}

export interface GetCommentsResponse {
  items: CommentItem[]
  total: number
}

@QueryHandler(GetCommentsQuery)
export class GetCommentsHandler
  implements IQueryHandler<GetCommentsQuery, GetCommentsResponse>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetCommentsQuery): Promise<GetCommentsResponse> {
    const { targetId, targetType, userId, parentId } = query

    const whereClause = {
      targetId,
      targetType,
      parentId: parentId ?? null
    }

    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          content: true,
          parentId: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              avatar: true
            }
          },
          _count: {
            select: {
              replies: true
            }
          }
        }
      }),
      this.prisma.comment.count({ where: whereClause })
    ])

    // Get like counts and user like status
    const commentIds = comments.map((c) => c.id)

    const [likeCounts, userLikes] = await Promise.all([
      this.prisma.reaction.groupBy({
        by: ['targetId'],
        where: {
          targetId: { in: commentIds },
          targetType: 'COMMENT'
        },
        _count: true
      }),
      userId
        ? this.prisma.reaction.findMany({
            where: {
              userId,
              targetId: { in: commentIds },
              targetType: 'COMMENT'
            },
            select: { targetId: true }
          })
        : Promise.resolve([])
    ])

    const likeCountMap = new Map(likeCounts.map((l) => [l.targetId, l._count]))
    const userLikeSet = new Set(userLikes.map((l) => l.targetId))

    const items: CommentItem[] = comments.map((comment) => ({
      id: comment.id,
      content: comment.content,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      user: comment.user,
      likeCount: likeCountMap.get(comment.id) || 0,
      isLiked: userLikeSet.has(comment.id),
      replyCount: comment._count.replies
    }))

    return { items, total }
  }
}
