import { Injectable, NotFoundException } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { GetPublicShopProfileQuery } from './get-public-shop-profile.query'

export interface PublicShopProfileDto {
  seller: {
    id: string
    name: string | null
    description: string | null
    coverPhoto: string | null
    foundedDate: Date | null
    facebookLink: string | null
    instagramLink: string | null
    twitterLink: string | null
    user: {
      id: string
      email: string
      avatar: string | null
    }
  }
  shop: {
    id: number
    phone: string
    status: string
    address: {
      id: number
      address: string
      provinceId: number
      districtId: number
      wardCode: string
    } | null
  } | null
  stats: {
    rating: number
    totalRatings: number
    followerCount: number
    productCount: number
    responseRate: number
    responseTime: string
    joinDate: Date
  }
}

@Injectable()
@QueryHandler(GetPublicShopProfileQuery)
export class GetPublicShopProfileHandler
  implements IQueryHandler<GetPublicShopProfileQuery, PublicShopProfileDto>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    query: GetPublicShopProfileQuery
  ): Promise<PublicShopProfileDto> {
    // Fetch seller with related data
    const seller = await this.prisma.seller.findUnique({
      where: { id: query.sellerId },
      select: {
        id: true,
        name: true,
        description: true,
        coverPhoto: true,
        foundedDate: true,
        facebookLink: true,
        instagramLink: true,
        twitterLink: true,
        user: {
          select: {
            id: true,
            email: true,
            avatar: true
          }
        },
        shops: {
          where: { isDeleted: false },
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            phone: true,
            status: true,
            address: {
              select: {
                id: true,
                address: true,
                provinceId: true,
                districtId: true,
                wardCode: true
              }
            }
          }
        },
        _count: {
          select: {
            products: {
              where: { isDeleted: false }
            }
          }
        }
      }
    })

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${query.sellerId} not found`)
    }

    // Get product count
    const productCount = seller._count.products

    // Get average rating from reviews (placeholder - implement when reviews are available)
    const rating = 4.5
    const totalRatings = 0

    // TODO: Implement these when follower system is ready
    const followerCount = 0
    const responseRate = 95
    const responseTime = 'trong vài phút'

    const result: PublicShopProfileDto = {
      seller: {
        id: seller.id,
        name: seller.name,
        description: seller.description,
        coverPhoto: seller.coverPhoto,
        foundedDate: seller.foundedDate,
        facebookLink: seller.facebookLink,
        instagramLink: seller.instagramLink,
        twitterLink: seller.twitterLink,
        user: {
          id: seller.user.id,
          email: seller.user.email,
          avatar: seller.user.avatar
        }
      },
      shop: seller.shops[0] || null,
      stats: {
        rating,
        totalRatings,
        followerCount,
        productCount,
        responseRate,
        responseTime,
        joinDate: seller.foundedDate || new Date()
      }
    }

    return result
  }
}
