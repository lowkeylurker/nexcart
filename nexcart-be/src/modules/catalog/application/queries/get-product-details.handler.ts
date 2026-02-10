import { HttpException, HttpStatus, Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { GetProductDetailsQuery } from './get-product-details.query'

export interface ProductVariantDto {
  id: number
  sku: string
  name: string
  attributes: Record<string, string>
  price: number
  discount: number
  imageUrl: string
  weight: number
  dimensions: {
    length: number
    width: number
    height: number
  }
}

export interface ProductDetailsDto {
  id: number
  name: string
  slug: string
  description: string
  price: number
  images: string[]
  status: string
  thumbnailUrl: string
  sku: string
  rating: number
  sold: number
  category: {
    id: number
    name: string
    slug: string
  }
  brand: {
    id: number
    name: string
    slug: string
  }
  seller: {
    id: string
    name: string | null
  }
  variants: ProductVariantDto[]
  specifications?: Array<{
    field: string
    content: string
  }>
}

@Injectable()
@QueryHandler(GetProductDetailsQuery)
export class GetProductDetailsHandler
  implements IQueryHandler<GetProductDetailsQuery, ProductDetailsDto>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetProductDetailsQuery): Promise<ProductDetailsDto> {
    const where: any = {
      isDeleted: false
    }

    if (query.productId) {
      where.id = query.productId
    } else if (query.slug) {
      where.slug = query.slug
    }

    const product = await this.prisma.product.findFirst({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        },
        brand: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        },
        seller: {
          select: {
            id: true,
            name: true
          }
        },
        productVariants: {
          select: {
            id: true,
            sku: true,
            name: true,
            price: true,
            discount: true,
            imageUrl: true,
            weight: true,
            length: true,
            width: true,
            height: true
          }
        },
        specifications: {
          select: {
            field: true,
            content: true
          }
        }
      }
    })

    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND)
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: 0,
      images: [],
      status: 'PUBLISHED',
      thumbnailUrl: product.thumbnailUrl,
      sku: product.sku,
      rating: product.rating,
      sold: product.sold,
      category: product.category,
      brand: product.brand,
      seller: product.seller,
      variants: product.productVariants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.name,
        attributes: {},
        price: v.price,
        discount: v.discount,
        imageUrl: v.imageUrl,
        weight: v.weight,
        dimensions: {
          length: v.length,
          width: v.width,
          height: v.height
        }
      })),
      specifications: product.specifications
    }
  }
}
