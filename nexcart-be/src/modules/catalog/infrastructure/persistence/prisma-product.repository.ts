import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { ProductMapper } from './product.mapper'
import { Product } from '../../domain/aggregates/product.aggregate'
import { IProductRepository } from '../../domain/ports/i-product.repository'

@Injectable()
export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(product: Product): Promise<Product> {
    const { product: productData, variants } =
      ProductMapper.toPersistence(product)

    const savedProduct = await this.prisma.product.upsert({
      where: { id: product.id || 0 },
      create: {
        ...productData,
        productVariants: {
          create: variants
        }
      },
      update: {
        ...productData,
        productVariants: {
          deleteMany: {},
          create: variants
        }
      },
      include: {
        productVariants: true
      }
    })

    return ProductMapper.toDomain(savedProduct)
  }

  async findById(id: number): Promise<Product | null> {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        isDeleted: false
      },
      include: {
        productVariants: true
      }
    })

    if (!product) {
      return null
    }

    return ProductMapper.toDomain(product)
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const product = await this.prisma.product.findFirst({
      where: {
        slug,
        isDeleted: false
      },
      include: {
        productVariants: true
      }
    })

    if (!product) {
      return null
    }

    return ProductMapper.toDomain(product)
  }

  async findBySellerId(sellerId: string): Promise<Product[]> {
    const products = await this.prisma.product.findMany({
      where: {
        sellerId,
        isDeleted: false
      },
      include: {
        productVariants: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return products.map((p) => ProductMapper.toDomain(p))
  }

  async findAll(filters?: {
    categoryId?: number
    brandId?: number
    status?: string
    page?: number
    limit?: number
  }): Promise<Product[]> {
    const where: any = {
      isDeleted: false
    }

    if (filters?.categoryId) {
      where.categoryId = filters.categoryId
    }

    if (filters?.brandId) {
      where.brandId = filters.brandId
    }

    const skip =
      filters?.page && filters?.limit
        ? (filters.page - 1) * filters.limit
        : undefined

    const products = await this.prisma.product.findMany({
      where,
      skip,
      take: filters?.limit,
      include: {
        productVariants: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return products.map((p) => ProductMapper.toDomain(p))
  }

  async count(filters?: {
    categoryId?: number
    brandId?: number
    status?: string
  }): Promise<number> {
    const where: any = {
      isDeleted: false
    }

    if (filters?.categoryId) {
      where.categoryId = filters.categoryId
    }

    if (filters?.brandId) {
      where.brandId = filters.brandId
    }

    return this.prisma.product.count({ where })
  }
}
