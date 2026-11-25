import { BadRequestException, NotFoundException } from '@nestjs/common'

import { ReviewService } from './review.service'

describe('ReviewService', () => {
  it('lists product reviews with total and average rating', async () => {
    const now = new Date()
    const prisma = {
      product: {
        findFirst: jest.fn().mockResolvedValue({ id: 10, rating: 4.5 })
      },
      review: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 1,
            productVariantId: 101,
            rating: 5,
            content: 'Vợt nhẹ, đánh êm',
            createdAt: now,
            updatedAt: now,
            buyer: {
              name: null,
              user: { name: 'Minh Anh', avatar: 'https://img.example/u.png' }
            }
          }
        ]),
        count: jest.fn().mockResolvedValue(1)
      }
    } as any

    const service = new ReviewService(prisma)
    const result = await service.listProductReviews(10, 1, 6)

    expect(result.total).toBe(1)
    expect(result.ratingAverage).toBe(4.5)
    expect(result.reviewList[0].buyer.name).toBe('Minh Anh')
    expect(result.reviewList[0].content).toBe('Vợt nhẹ, đánh êm')
  })

  it('throws 404 when product is missing', async () => {
    const prisma = {
      product: {
        findFirst: jest.fn().mockResolvedValue(null)
      }
    } as any

    const service = new ReviewService(prisma)

    await expect(service.listProductReviews(999)).rejects.toThrow(
      NotFoundException
    )
  })

  it('creates a review and updates average product rating', async () => {
    const now = new Date()
    const productUpdate = jest.fn().mockResolvedValue({ id: 10, rating: 4.5 })
    const reviewCreate = jest.fn().mockResolvedValue({ id: 2 })
    const prisma = {
      product: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({
            id: 10,
            productVariants: [{ id: 101 }]
          })
          .mockResolvedValueOnce({ id: 10, rating: 4.5 }),
        update: productUpdate
      },
      review: {
        create: reviewCreate,
        aggregate: jest.fn().mockResolvedValue({ _avg: { rating: 4.5 } }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 2,
            productVariantId: 101,
            rating: 5,
            content: 'Rất tốt',
            createdAt: now,
            updatedAt: now,
            buyer: {
              name: 'Buyer 1',
              user: { name: 'Buyer 1', avatar: '' }
            }
          }
        ]),
        count: jest.fn().mockResolvedValue(2)
      }
    } as any

    const service = new ReviewService(prisma)
    const result = await service.createReview({
      userId: 'user-1',
      buyerId: 'buyer-1',
      productId: 10,
      rating: 5,
      content: 'Rất tốt'
    })

    expect(reviewCreate).toHaveBeenCalledWith({
      data: {
        buyerId: 'buyer-1',
        productVariantId: 101,
        rating: 5,
        content: 'Rất tốt'
      }
    })
    expect(productUpdate).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { rating: 4.5 }
    })
    expect(result.ratingAverage).toBe(4.5)
    expect(result.total).toBe(2)
  })

  it('rejects out-of-range rating values', async () => {
    const prisma = {} as any
    const service = new ReviewService(prisma)

    await expect(
      service.createReview({
        userId: 'user-1',
        buyerId: 'buyer-1',
        productId: 10,
        rating: 6
      })
    ).rejects.toThrow(BadRequestException)
  })
})
