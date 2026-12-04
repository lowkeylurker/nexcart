import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { Prisma, Role, StockTransactionType } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { UpdateProductRequestDto } from './application/dtos/update-product.request.dto'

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
  specifications?: { field: string; content: string }[]
}

export interface CatalogFilterOptionDto {
  id: number
  name: string
  slug: string
}

export interface ListProductsResponse {
  products: ProductListDto[]
  categories: CatalogFilterOptionDto[]
  brands: CatalogFilterOptionDto[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type ProductSortOption =
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'best_selling'

export interface ListProductsInput {
  categoryId?: number
  categoryIds?: number[]
  brandId?: number
  brandIds?: number[]
  status?: string
  page?: number
  limit?: number
  search?: string
  minPrice?: number
  maxPrice?: number
  rating?: number
  sort?: ProductSortOption
  includeSpecifications?: boolean
  inStock?: boolean
}

export interface ProductVariantDto {
  id: number
  sku: string
  name: string
  attributes: Record<string, string>
  price: number
  discount: number
  stock: number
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
  variants: ProductVariantDto[]
  specifications?: Array<{
    field: string
    content: string
  }>
}

export interface CreateProductVariantInput {
  sku: string
  name: string
  attributes: Record<string, string>
  priceOverride: number | null
  discount: number
  imageUrl: string
  weight: number
  length: number
  width: number
  height: number
  initialStock?: number
}

export interface CreateProductInput {
  name: string
  slug: string
  description: string
  price: number
  images: string[]
  categoryId: number
  brandId: number
  thumbnailUrl: string
  sku: string
  variants: CreateProductVariantInput[]
}

/**
 * Handles product browsing, creation, updates, deletion, and publishing.
 */
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(input: ListProductsInput): Promise<ListProductsResponse> {
    const page = Math.max(1, input.page ?? 1)
    const limit = Math.max(1, Math.min(100, input.limit ?? 20))
    const where: Prisma.ProductWhereInput = {
      isDeleted: false
    }

    if (input.categoryIds && input.categoryIds.length > 0) {
      where.categoryId = { in: input.categoryIds }
    } else if (input.categoryId) {
      where.categoryId = input.categoryId
    }

    if (input.brandIds && input.brandIds.length > 0) {
      where.brandId = { in: input.brandIds }
    } else if (input.brandId) {
      where.brandId = input.brandId
    }

    if (input.rating && input.rating > 0) {
      where.rating = { gte: input.rating }
    }

    if (input.inStock) {
      where.productVariants = { some: {} }
    }

    if (input.search?.trim()) {
      const q = input.search.trim()
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        {
          specifications: {
            some: { content: { contains: q, mode: 'insensitive' } }
          }
        }
      ]
    }

    const needsInMemoryPass =
      input.inStock ||
      input.minPrice !== undefined ||
      input.maxPrice !== undefined ||
      input.sort === 'price_asc' ||
      input.sort === 'price_desc'

    const skip = (page - 1) * limit
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      input.sort === 'best_selling' ? { sold: 'desc' } : { createdAt: 'desc' }

    const productSelect = {
      id: true,
      sku: true,
      name: true,
      slug: true,
      thumbnailUrl: true,
      rating: true,
      sold: true,
      categoryId: true,
      brandId: true,
      createdAt: true,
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
    } as const

    const [rawProducts, dbTotal, categories, brands] = await Promise.all([
      this.prisma.product.findMany({
        where,
        ...(needsInMemoryPass ? {} : { skip, take: limit }),
        select: productSelect,
        orderBy
      }),
      needsInMemoryPass
        ? Promise.resolve(0)
        : this.prisma.product.count({ where }),
      this.prisma.category?.findMany
        ? this.prisma.category.findMany({
            where: { isDeleted: false },
            select: { id: true, name: true, slug: true },
            orderBy: { name: 'asc' }
          })
        : Promise.resolve([]),
      this.prisma.brand?.findMany
        ? this.prisma.brand.findMany({
            where: { isDeleted: false },
            select: { id: true, name: true, slug: true },
            orderBy: { name: 'asc' }
          })
        : Promise.resolve([])
    ])

    let computedProducts = rawProducts.map((p) => {
      const lowestPriceVariant = p.productVariants.reduce((min, v) => {
        const effectivePrice = Math.round(v.price * (1 - v.discount / 100))
        return effectivePrice < min ? effectivePrice : min
      }, Infinity)

      return {
        raw: p,
        effectivePrice: lowestPriceVariant === Infinity ? 0 : lowestPriceVariant
      }
    })

    const availableInventory = input.inStock
      ? await this.buildVariantStockMap(
          rawProducts.flatMap((product) =>
            product.productVariants.map(({ sku }) => sku)
          )
        )
      : undefined
    if (availableInventory) {
      computedProducts = computedProducts.filter(({ raw }) =>
        raw.productVariants.some(
          (variant) =>
            this.resolveVariantStock(
              variant.sku,
              variant.shopProductVariants,
              availableInventory
            ) > 0
        )
      )
    }

    if (input.minPrice !== undefined) {
      computedProducts = computedProducts.filter(
        (entry) =>
          entry.raw.productVariants.length > 0 &&
          entry.effectivePrice >= input.minPrice!
      )
    }

    if (input.maxPrice !== undefined) {
      computedProducts = computedProducts.filter(
        (entry) =>
          entry.raw.productVariants.length > 0 &&
          entry.effectivePrice <= input.maxPrice!
      )
    }

    if (input.sort === 'price_asc') {
      computedProducts.sort(
        (a, b) =>
          Number(!a.raw.productVariants.length) -
            Number(!b.raw.productVariants.length) ||
          a.effectivePrice - b.effectivePrice
      )
    } else if (input.sort === 'price_desc') {
      computedProducts.sort(
        (a, b) =>
          Number(!a.raw.productVariants.length) -
            Number(!b.raw.productVariants.length) ||
          b.effectivePrice - a.effectivePrice
      )
    }

    const total = needsInMemoryPass ? computedProducts.length : dbTotal
    const pagedEntries = needsInMemoryPass
      ? computedProducts.slice(skip, skip + limit)
      : computedProducts

    const allSkus = pagedEntries.flatMap((entry) =>
      entry.raw.productVariants.map((v) => v.sku)
    )
    const [inventoryMap, specifications] = await Promise.all([
      availableInventory ?? this.buildVariantStockMap(allSkus),
      input.includeSpecifications && pagedEntries.length > 0
        ? this.prisma.productSpecification.findMany({
            where: { productId: { in: pagedEntries.map(({ raw }) => raw.id) } },
            select: { productId: true, field: true, content: true },
            orderBy: { id: 'asc' }
          })
        : []
    ])
    const specsByProduct = new Map<
      number,
      NonNullable<ProductListDto['specifications']>
    >()
    for (const { productId, field, content } of specifications) {
      const existing = specsByProduct.get(productId)
      if (existing) existing.push({ field, content })
      else specsByProduct.set(productId, [{ field, content }])
    }

    const productDtos: ProductListDto[] = pagedEntries.map(
      ({ raw: p, effectivePrice }) => {
        const variants: ProductVariantSummaryDto[] = p.productVariants.map(
          (v) => {
            const stock = this.resolveVariantStock(
              v.sku,
              v.shopProductVariants,
              inventoryMap
            )
            return {
              id: v.id,
              sku: v.sku,
              name: v.name,
              price: v.price,
              discount: v.discount,
              stock
            }
          }
        )

        const totalStock = variants.reduce((sum, v) => sum + v.stock, 0)

        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          price: effectivePrice,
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
          variants,
          ...(input.includeSpecifications
            ? { specifications: specsByProduct.get(p.id) ?? [] }
            : {})
        }
      }
    )

    return {
      products: productDtos,
      categories,
      brands,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  }

  async getProductDetails(
    productId?: number,
    slug?: string
  ): Promise<ProductDetailsDto> {
    const where: Prisma.ProductWhereInput = {
      isDeleted: false
    }

    if (productId) {
      where.id = productId
    } else if (slug) {
      where.slug = slug
    }

    const product = await this.prisma.product.findFirst({
      where,
      include: {
        category: {
          select: { id: true, name: true, slug: true }
        },
        brand: {
          select: { id: true, name: true, slug: true }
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
            height: true,
            shopProductVariants: {
              select: { stockQuantity: true }
            }
          }
        },
        specifications: {
          select: { field: true, content: true }
        }
      }
    })

    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND)
    }

    const skus = product.productVariants.map((v) => v.sku)
    const inventoryMap = await this.buildVariantStockMap(skus)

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
      variants: product.productVariants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.name,
        attributes: {},
        price: v.price,
        discount: v.discount,
        stock: this.resolveVariantStock(
          v.sku,
          v.shopProductVariants ?? [],
          inventoryMap
        ),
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

  async createProduct(input: CreateProductInput) {
    const existingProduct = await this.prisma.product.findFirst({
      where: { slug: input.slug },
      select: { id: true }
    })

    if (existingProduct) {
      throw new HttpException(
        'Product with this slug already exists',
        HttpStatus.CONFLICT
      )
    }

    const seenSkus = new Set<string>()
    for (const variant of input.variants) {
      if (!variant.sku || variant.sku.trim().length === 0) {
        throw new BadRequestException('SKU cannot be empty')
      }
      if (seenSkus.has(variant.sku)) {
        throw new BadRequestException(
          `Duplicate variant SKU '${variant.sku}' in request`
        )
      }
      seenSkus.add(variant.sku)

      if (variant.discount < 0 || variant.discount > 100) {
        throw new BadRequestException('Discount must be between 0 and 100')
      }
      if (variant.weight <= 0) {
        throw new BadRequestException('Weight must be positive')
      }
    }

    const variantSkus = Array.from(seenSkus)
    if (variantSkus.length > 0) {
      const existingVariant = await this.prisma.productVariant.findFirst({
        where: { sku: { in: variantSkus } },
        select: { sku: true }
      })

      if (existingVariant) {
        throw new HttpException(
          `Variant SKU '${existingVariant.sku}' already exists`,
          HttpStatus.CONFLICT
        )
      }
    }

    const defaultShop = this.prisma.shop
      ? await this.prisma.shop.findFirst({
          where: { isDeleted: false },
          orderBy: { id: 'asc' },
          select: { id: true }
        })
      : null

    const product = await this.prisma.product.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        thumbnailUrl: input.thumbnailUrl,
        sku: input.sku,
        categoryId: input.categoryId,
        brandId: input.brandId,
        rating: 0,
        sold: 0,
        productVariants: {
          create: input.variants.map((variant) => ({
            sku: variant.sku,
            name: variant.name,
            price: variant.priceOverride ?? input.price,
            discount: variant.discount,
            imageUrl: variant.imageUrl,
            weight: variant.weight,
            length: variant.length,
            width: variant.width,
            height: variant.height,
            ...(defaultShop
              ? {
                  shopProductVariants: {
                    create: {
                      shopId: defaultShop.id,
                      stockQuantity: variant.initialStock ?? 0
                    }
                  }
                }
              : {})
          }))
        }
      },
      include: {
        productVariants: true
      }
    })

    if (this.prisma.inventoryItem && product.productVariants?.length) {
      for (const variant of input.variants) {
        const qty = Math.max(0, variant.initialStock ?? 0)
        const inv = await this.prisma.inventoryItem.upsert({
          where: { sku: variant.sku },
          update: {},
          create: {
            productId: String(product.id),
            sku: variant.sku,
            quantity: qty,
            reserved: 0
          }
        })
        if (qty > 0 && this.prisma.stockTransaction) {
          await this.prisma.stockTransaction.create({
            data: {
              inventoryItemId: inv.id,
              type: StockTransactionType.INBOUND,
              delta: qty,
              reason: 'Initial stock on product creation'
            }
          })
        }
      }
    }

    return product
  }

  async updateProduct(id: number, dto: UpdateProductRequestDto) {
    const existing = await this.prisma.product.findFirst({
      where: { id, isDeleted: false },
      include: { productVariants: { orderBy: { id: 'asc' }, take: 1 } }
    })
    if (!existing) {
      throw new NotFoundException('Product not found')
    }

    if (dto.slug && dto.slug !== existing.slug) {
      const slugConflict = await this.prisma.product.findFirst({
        where: { slug: dto.slug, id: { not: id } },
        select: { id: true }
      })
      if (slugConflict) {
        throw new HttpException(
          'Product with this slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.thumbnailUrl !== undefined
          ? { thumbnailUrl: dto.thumbnailUrl }
          : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.brandId !== undefined ? { brandId: dto.brandId } : {})
      },
      include: { productVariants: true }
    })

    if (
      updated.productVariants[0] &&
      (dto.defaultVariantPrice !== undefined ||
        dto.defaultVariantDiscount !== undefined)
    ) {
      await this.prisma.productVariant.update({
        where: { id: updated.productVariants[0].id },
        data: {
          ...(dto.defaultVariantPrice !== undefined
            ? { price: dto.defaultVariantPrice }
            : {}),
          ...(dto.defaultVariantDiscount !== undefined
            ? { discount: dto.defaultVariantDiscount }
            : {})
        }
      })
    }

    return updated
  }

  async deleteProduct(id: number) {
    const existing = await this.prisma.product.findFirst({
      where: { id, isDeleted: false },
      select: { id: true }
    })
    if (!existing) {
      throw new NotFoundException('Product not found')
    }

    await this.prisma.product.update({
      where: { id },
      data: { isDeleted: true }
    })

    return { message: 'Product deleted successfully' }
  }

  async publishProduct(productId: number, role: Role) {
    if (role !== Role.ADMIN) {
      throw new ForbiddenException('Only ADMIN can publish products')
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        isDeleted: false
      },
      include: {
        productVariants: true
      }
    })

    if (!product) {
      throw new NotFoundException('Product not found')
    }

    if (product.productVariants.length === 0) {
      throw new BadRequestException(
        'Cannot publish product without at least one variant'
      )
    }

    return {
      ...product,
      published: true
    }
  }

  private async buildVariantStockMap(
    skus: string[]
  ): Promise<Map<string, number>> {
    if (skus.length === 0 || !this.prisma.inventoryItem?.findMany) {
      return new Map()
    }

    const inventoryRows = await this.prisma.inventoryItem.findMany({
      where: { sku: { in: skus } },
      select: { sku: true, quantity: true, reserved: true }
    })

    return new Map(
      inventoryRows.map((i) => [i.sku, Math.max(0, i.quantity - i.reserved)])
    )
  }

  private resolveVariantStock(
    sku: string,
    shopProductVariants: Array<{ stockQuantity: number }>,
    inventoryMap: Map<string, number>
  ): number {
    if (inventoryMap.has(sku)) {
      return inventoryMap.get(sku) ?? 0
    }

    return shopProductVariants.reduce((sum, spv) => sum + spv.stockQuantity, 0)
  }
}
