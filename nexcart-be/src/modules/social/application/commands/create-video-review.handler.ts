import { BadRequestException } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateVideoReviewCommand } from './create-video-review.command'

@CommandHandler(CreateVideoReviewCommand)
export class CreateVideoReviewHandler
  implements ICommandHandler<CreateVideoReviewCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateVideoReviewCommand) {
    const {
      userId,
      productId,
      videoUrl,
      thumbnailUrl,
      storageKey,
      duration,
      caption
    } = command

    // Validate product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId }
    })

    if (!product) {
      throw new BadRequestException('Product not found')
    }

    // Validate duration (max 60 seconds)
    if (duration > 60) {
      throw new BadRequestException('Video duration cannot exceed 60 seconds')
    }

    // Get user internal ID from clerkId
    const user = await this.prisma.user.findUnique({
      where: { clerkId: userId }
    })

    if (!user) {
      throw new BadRequestException('User not found')
    }

    const videoReview = await this.prisma.videoReview.create({
      data: {
        userId: user.id,
        productId,
        videoUrl,
        thumbnailUrl,
        storageKey,
        duration,
        caption,
        status: 'PUBLISHED' // Auto-publish for now, can add moderation later
      },
      include: {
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
        }
      }
    })

    return videoReview
  }
}
