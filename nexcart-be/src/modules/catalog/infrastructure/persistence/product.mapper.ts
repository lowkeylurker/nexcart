import { Injectable } from '@nestjs/common'
import {
  Product as PrismaProduct,
  ProductVariant as PrismaVariant
} from '@prisma/client'

import {
  Product,
  ProductStatus
} from '../../domain/aggregates/product.aggregate'
import { ProductVariant } from '../../domain/entities/product-variant.entity'

type PrismaProductWithVariants = PrismaProduct & {
  productVariants?: PrismaVariant[]
}

@Injectable()
export class ProductMapper {
  static toDomain(prismaProduct: PrismaProductWithVariants): Product {
    const variants: ProductVariant[] = []

    if (prismaProduct.productVariants) {
      for (const v of prismaProduct.productVariants) {
        const variant = ProductVariant.reconstitute(
          v.id,
          v.productId,
          v.sku,
          v.name,
          {},
          v.price,
          v.discount,
          v.imageUrl,
          v.weight,
          v.length,
          v.width,
          v.height
        )
        variants.push(variant)
      }
    }

    return Product.reconstitute(
      prismaProduct.id,
      prismaProduct.name,
      prismaProduct.slug,
      prismaProduct.description,
      0, // Default price
      [], // Default images
      ProductStatus.DRAFT, // Default status
      prismaProduct.categoryId,
      prismaProduct.brandId,
      prismaProduct.sellerId,
      variants,
      prismaProduct.thumbnailUrl,
      prismaProduct.sku,
      prismaProduct.rating,
      prismaProduct.sold
    )
  }

  static toPersistence(product: Product): {
    product: Omit<PrismaProduct, 'id' | 'createdAt' | 'updatedAt'>
    variants: Array<
      Omit<PrismaVariant, 'id' | 'productId' | 'createdAt' | 'updatedAt'>
    >
  } {
    const variants = product.variants

    return {
      product: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        thumbnailUrl: product.thumbnailUrl,
        sku: product.sku,
        rating: product['_rating'] || 0,
        sold: product['_sold'] || 0,
        isDeleted: false,
        categoryId: product.categoryId,
        brandId: product.brandId,
        sellerId: product.sellerId
      },
      variants: variants.map((v) => ({
        sku: v.sku,
        name: v.name,
        price: v['_priceOverride']?.['_value'] || 0,
        discount: v['_discount'],
        imageUrl: v['_imageUrl'],
        weight: v['_weight'],
        length: v['_dimensions'].length,
        width: v['_dimensions'].width,
        height: v['_dimensions'].height
      }))
    }
  }
}
