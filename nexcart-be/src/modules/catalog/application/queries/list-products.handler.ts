import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { ListProductsQuery } from './list-products.query'

export interface ProductVariantSummaryDto {
  id: number
  sku: string
  name: string
  price: number
  discount: number
  stock: number
}

export interface ProductListDto {
  id: number
  sku: string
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
  stock: number
  variants: ProductVariantSummaryDto[]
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
    const where: Prisma.ProductWhereInput = {
      isDeleted: false
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId
    }

    if (query.brandId) {
      where.brandId = query.brandId
    }

    if (query.search?.trim()) {
      const q = query.search.trim()
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } }
      ]
    }

    const skip = (query.page - 1) * query.limit

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: query.limit,
        select: {
          id: true,
          sku: true,
          name: true,
          slug: true,
          thumbnailUrl: true,
          rating: true,
          sold: true,
          categoryId: true,
          brandId: true,
          category: {
            select: { name: true }
          },
          brand: {
            select: { name: true }
          },
          productVariants: {
            select: {
              id: true,
              sku: true,
              name: true,
              price: true,
              discount: true,
              shopProductVariants: {
                select: { stockQuantity: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.product.count({ where })
    ])

    const allSkus = products.flatMap((p) => p.productVariants.map((v) => v.sku))
    const inventoryRows =
      allSkus.length > 0
        ? await this.prisma.inventoryItem.findMany({
            where: { sku: { in: allSkus } },
            select: { sku: true, quantity: true, reserved: true }
          })
        : []
    const inventoryMap = new Map(
      inventoryRows.map((i) => [i.sku, Math.max(0, i.quantity - i.reserved)])
    )

    const productDtos: ProductListDto[] = products.map((p) => {
      const lowestPriceVariant = p.productVariants.reduce((min, v) => {
        const effectivePrice = v.price * (1 - v.discount / 100)
        return effectivePrice < min ? effectivePrice : min
      }, Infinity)

      const variants: ProductVariantSummaryDto[] = p.productVariants.map((v) => {
        const fallbackStock = v.shopProductVariants.reduce(
          (sum, spv) => sum + spv.stockQuantity,
          0
        )
        const stock = inventoryMap.has(v.sku)
          ? (inventoryMap.get(v.sku) ?? 0)
          : fallbackStock
        return {
          id: v.id,
          sku: v.sku,
          name: v.name,
          price: v.price,
          discount: v.discount,
          stock
        }
      })

      const totalStock = variants.reduce((sum, v) => sum + v.stock, 0)

      return {
        id: p.id,
        sku: p.sku,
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
        variantCount: variants.length,
        stock: totalStock,
        variants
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
