import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListProductsQuery } from './list-products.query'

export interface ProductListDto {
  id: number
  name: string
  slug: string
  price: number
  thumbnailUrl: string
  status: string
  rating: number
  sold: number
  categoryId: number
  brandId: number
  categoryName?: string
  brandName?: string
  variantCount: number
}

export interface ListProductsResponse {
  products: ProductListDto[]
  total: number
  page: number
  limit: number
  totalPages: number
}

@Injectable()
@QueryHandler(ListProductsQuery)
export class ListProductsHandler
  implements IQueryHandler<ListProductsQuery, ListProductsResponse>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListProductsQuery): Promise<ListProductsResponse> {
    const where: any = {
      isDeleted: false
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId
    }

    if (query.brandId) {
      where.brandId = query.brandId
    }

    if (query.status) {
      where.status = query.status
    }

    const skip = (query.page - 1) * query.limit

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: query.limit,
        select: {
          id: true,
          name: true,
          slug: true,
          thumbnailUrl: true,
          rating: true,
          sold: true,
          categoryId: true,
          brandId: true,
          category: {
            select: {
              name: true
            }
          },
          brand: {
            select: {
              name: true
            }
          },
          productVariants: {
            select: {
              id: true,
              price: true,
              discount: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      this.prisma.product.count({ where })
    ])

    const productDtos: ProductListDto[] = products.map((p) => {
      const lowestPriceVariant = p.productVariants.reduce((min, v) => {
        const effectivePrice = v.price * (1 - v.discount / 100)
        return effectivePrice < min ? effectivePrice : min
      }, Infinity)

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: lowestPriceVariant === Infinity ? 0 : lowestPriceVariant,
        thumbnailUrl: p.thumbnailUrl,
        status: 'PUBLISHED',
        rating: p.rating,
        sold: p.sold,
        categoryId: p.categoryId,
        brandId: p.brandId,
        categoryName: p.category.name,
        brandName: p.brand.name,
        variantCount: p.productVariants.length
      }
    })

    return {
      products: productDtos,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit)
    }
  }
}
