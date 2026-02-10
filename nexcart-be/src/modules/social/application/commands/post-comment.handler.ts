import { BadRequestException } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { PostCommentCommand } from './post-comment.command'

@CommandHandler(PostCommentCommand)
export class PostCommentHandler implements ICommandHandler<PostCommentCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: PostCommentCommand) {
    const { userId, targetId, targetType, content, parentId } = command

    // Get user internal ID from clerkId
    const user = await this.prisma.user.findUnique({
      where: { clerkId: userId }
    })

    if (!user) {
      throw new BadRequestException('User not found')
    }

    // Validate parent comment if provided
    if (parentId) {
      const parentComment = await this.prisma.comment.findUnique({
        where: { id: parentId }
      })

      if (!parentComment) {
        throw new BadRequestException('Parent comment not found')
      }

      // Ensure parent comment belongs to the same target
      if (
        parentComment.targetId !== targetId ||
        parentComment.targetType !== targetType
      ) {
        throw new BadRequestException(
          'Parent comment must belong to the same target'
        )
      }

      // Prevent deep nesting (max 1 level of replies)
      if (parentComment.parentId !== null) {
        throw new BadRequestException('Cannot reply to a reply')
      }
    }

    // Validate target exists
    if (targetType === 'VIDEO') {
      const video = await this.prisma.videoReview.findUnique({
        where: { id: targetId }
      })
      if (!video) {
        throw new BadRequestException('Video not found')
      }
    }

    const comment = await this.prisma.comment.create({
      data: {
        userId: user.id,
        targetId,
        targetType,
        content,
        parentId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      }
    })

    return {
      ...comment,
      likeCount: 0,
      isLiked: false,
      replyCount: 0
    }
  }
}
