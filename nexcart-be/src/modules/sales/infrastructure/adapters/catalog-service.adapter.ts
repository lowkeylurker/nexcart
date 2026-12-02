import { Injectable } from '@nestjs/common'
import { type Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { ICatalogServiceAdapter } from '../../domain/ports/i-catalog-service.adapter'
import { ProductPriceInfo } from '../../domain/services/order-domain.service'

@Injectable()
export class CatalogServiceAdapter implements ICatalogServiceAdapter {
  constructor(private readonly prisma: PrismaService) {}

  async getProductPrices(
    skus: string[],
    db: Prisma.TransactionClient = this.prisma
  ): Promise<Map<string, ProductPriceInfo>> {
    const priceMap = new Map<string, ProductPriceInfo>()
    const uniqueSkus = Array.from(new Set(skus))
    if (uniqueSkus.length === 0) {
      return priceMap
    }

    const [variants, defaultShop] = await Promise.all([
      db.productVariant.findMany({
        where: {
          sku: { in: uniqueSkus },
          product: { isDeleted: false }
        },
        include: {
          product: true,
          shopProductVariants: {
            take: 1,
            orderBy: { id: 'asc' }
          }
        }
      }),
      db.shop.findFirst({
        where: { isDeleted: false },
        orderBy: { id: 'asc' },
        select: { id: true }
      })
    ])

    for (const variant of variants) {
      const effectivePrice = Math.max(
        0,
        Math.round(variant.price * (1 - (variant.discount || 0) / 100))
      )
      const shopId =
        variant.shopProductVariants[0]?.shopId ?? defaultShop?.id ?? null

      priceMap.set(variant.sku, {
        productId: variant.product.id.toString(),
        variantId: variant.id,
        shopId,
        sku: variant.sku,
        name: `${variant.product.name} - ${variant.name}`,
        price: effectivePrice
      })
    }

    return priceMap
  }
}
