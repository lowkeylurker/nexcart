import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListReviewsQuery } from './list-reviews.query'

export interface ReviewDto {
  id: number
  rating: number
  content: string | null
  createdAt: Date
  buyer: {
    id: string
    name: string | null
  }
}

export interface ListReviewsResponse {
  reviewList: ReviewDto[]
  total: number
}

@Injectable()
@QueryHandler(ListReviewsQuery)
export class ListReviewsHandler
  implements IQueryHandler<ListReviewsQuery, ListReviewsResponse>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListReviewsQuery): Promise<ListReviewsResponse> {
    const skip = (query.page - 1) * query.limit

    // Get product variant IDs for this product
    const productVariants = await this.prisma.productVariant.findMany({
      where: { productId: query.productId },
      select: { id: true }
    })

    const variantIds = productVariants.map((v) => v.id)

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: {
          productVariantId: { in: variantIds },
          isDeleted: false
        },
        select: {
          id: true,
          rating: true,
          content: true,
          createdAt: true,
          buyer: {
            select: {
              id: true,
              name: true
            }
          }
        },
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.review.count({
        where: {
          productVariantId: { in: variantIds },
          isDeleted: false
        }
      })
    ])

    return { reviewList: reviews, total }
  }
}
