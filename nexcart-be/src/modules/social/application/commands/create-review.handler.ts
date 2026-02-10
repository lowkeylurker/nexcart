import { Injectable, BadRequestException } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateReviewCommand } from './create-review.command'

@Injectable()
@CommandHandler(CreateReviewCommand)
export class CreateReviewHandler
  implements ICommandHandler<CreateReviewCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateReviewCommand) {
    // Get buyer
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: command.buyerId }
      }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found')
    }

    // Get first product variant for this product
    const productVariant = await this.prisma.productVariant.findFirst({
      where: { productId: command.productId }
    })

    if (!productVariant) {
      throw new BadRequestException('Product not found')
    }

    // Create the review
    const review = await this.prisma.review.create({
      data: {
        buyerId: buyer.id,
        productVariantId: productVariant.id,
        rating: command.rating,
        content: command.content
      }
    })

    // Update product rating average
    const reviews = await this.prisma.review.findMany({
      where: {
        productVariant: { productId: command.productId },
        isDeleted: false
      },
      select: { rating: true }
    })

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length

    await this.prisma.product.update({
      where: { id: command.productId },
      data: { rating: avgRating }
    })

    return {
      reviewList: [review],
      ratingAverage: avgRating
    }
  }
}
