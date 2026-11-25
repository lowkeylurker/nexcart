import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface ReviewItemDto {
  id: number
  product_variant_id: number
  rating: number
  content: string
  created_at: Date
  updated_at: Date
  buyer: {
    name: string
    user: {
      avatar: string
    }
  }
}

export interface ProductReviewsResponseDto {
  reviewList: ReviewItemDto[]
  total: number
  ratingAverage: number
}

export interface CreateReviewInput {
  userId: string
  buyerId: string | null
  productId: number
  productVariantId?: number
  rating: number
  content?: string
}

/**
 * Manages product reviews and recalculates product aggregate ratings.
 */
@Injectable()
export class ReviewService {
  constructor(private readonly prisma: PrismaService) {}

  async listProductReviews(
    productId: number,
    page = 1,
    per = 6
  ): Promise<ProductReviewsResponseDto> {
    const safePage = Math.max(1, page)
    const safePer = Math.max(1, Math.min(50, per))
    const skip = (safePage - 1) * safePer

    const product = await this.prisma.product.findFirst({
      where: { id: productId, isDeleted: false },
      select: { id: true, rating: true }
    })

    if (!product) {
      throw new NotFoundException('Product not found')
    }

    const where = {
      isDeleted: false,
      productVariant: { productId }
    }

    const [rows, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: safePer,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: {
            select: {
              name: true,
              user: { select: { name: true, avatar: true } }
            }
          }
        }
      }),
      this.prisma.review.count({ where })
    ])

    return {
      reviewList: rows.map((row) => ({
        id: row.id,
        product_variant_id: row.productVariantId,
        rating: row.rating,
        content: row.content ?? '',
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        buyer: {
          name: row.buyer?.user?.name || row.buyer?.name || 'Khách hàng',
          user: {
            avatar: row.buyer?.user?.avatar || ''
          }
        }
      })),
      total,
      ratingAverage: Number((product.rating ?? 0).toFixed(1))
    }
  }

  async createReview(
    input: CreateReviewInput
  ): Promise<ProductReviewsResponseDto> {
    if (input.rating < 1 || input.rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5')
    }

    const product = await this.prisma.product.findFirst({
      where: { id: input.productId, isDeleted: false },
      include: {
        productVariants: {
          orderBy: { id: 'asc' },
          select: { id: true }
        }
      }
    })

    if (!product) {
      throw new NotFoundException('Product not found')
    }

    if (product.productVariants.length === 0) {
      throw new BadRequestException('Product has no variants to review')
    }

    const targetVariant = input.productVariantId
      ? product.productVariants.find((v) => v.id === input.productVariantId)
      : product.productVariants[0]

    if (!targetVariant) {
      throw new BadRequestException(
        'Variant does not belong to specified product'
      )
    }

    let buyerId = input.buyerId
    if (!buyerId) {
      const existingBuyer = await this.prisma.buyer.findUnique({
        where: { userId: input.userId },
        select: { id: true }
      })
      if (existingBuyer) {
        buyerId = existingBuyer.id
      } else {
        const createdBuyer = await this.prisma.buyer.create({
          data: { userId: input.userId },
          select: { id: true }
        })
        buyerId = createdBuyer.id
      }
    }

    await this.prisma.review.create({
      data: {
        buyerId,
        productVariantId: targetVariant.id,
        rating: Math.round(input.rating),
        content: input.content?.trim() || ''
      }
    })

    const avgResult = await this.prisma.review.aggregate({
      where: {
        isDeleted: false,
        productVariant: { productId: input.productId }
      },
      _avg: { rating: true }
    })

    const nextRating = Number((avgResult._avg.rating ?? 0).toFixed(1))
    await this.prisma.product.update({
      where: { id: input.productId },
      data: { rating: nextRating }
    })

    return this.listProductReviews(input.productId, 1, 6)
  }
}
