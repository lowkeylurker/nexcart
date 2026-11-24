import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { ICatalogServiceAdapter } from '../../domain/ports/i-catalog-service.adapter'
import { ProductPriceInfo } from '../../domain/services/order-domain.service'

@Injectable()
export class CatalogServiceAdapter implements ICatalogServiceAdapter {
  constructor(private readonly prisma: PrismaService) {}

  async getProductPrices(
    skus: string[]
  ): Promise<Map<string, ProductPriceInfo>> {
    const priceMap = new Map<string, ProductPriceInfo>()
    const uniqueSkus = Array.from(new Set(skus))
    if (uniqueSkus.length === 0) {
      return priceMap
    }

    const variants = await this.prisma.productVariant.findMany({
      where: {
        sku: { in: uniqueSkus },
        product: { isDeleted: false }
      },
      include: {
        product: {
          include: {
            seller: {
              include: {
                shops: {
                  where: { isDeleted: false },
                  take: 1,
                  orderBy: { createdAt: 'desc' }
                }
              }
            }
          }
        },
        shopProductVariants: {
          take: 1,
          orderBy: { id: 'asc' }
        }
      }
    })

    for (const variant of variants) {
      const effectivePrice = Math.max(
        0,
        Math.round(variant.price * (1 - (variant.discount || 0) / 100))
      )
      const shopId =
        variant.shopProductVariants[0]?.shopId ??
        variant.product.seller?.shops[0]?.id ??
        null

      priceMap.set(variant.sku, {
        productId: variant.product.id.toString(),
        variantId: variant.id,
        sellerId: variant.product.sellerId,
        shopId,
        sku: variant.sku,
        name: `${variant.product.name} - ${variant.name}`,
        price: effectivePrice
      })
    }

    return priceMap
  }
}
