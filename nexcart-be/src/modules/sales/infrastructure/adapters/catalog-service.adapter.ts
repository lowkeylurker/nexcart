import { Injectable } from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'

import { GetProductDetailsQuery } from '../../../catalog/application/queries/get-product-details.query'
import { ICatalogServiceAdapter } from '../../domain/ports/i-catalog-service.adapter'
import { ProductPriceInfo } from '../../domain/services/order-domain.service'

@Injectable()
export class CatalogServiceAdapter implements ICatalogServiceAdapter {
  constructor(private readonly queryBus: QueryBus) {}

  async getProductPrices(
    skus: string[]
  ): Promise<Map<string, ProductPriceInfo>> {
    const priceMap = new Map<string, ProductPriceInfo>()

    for (const sku of skus) {
      try {
        const query = new GetProductDetailsQuery(undefined, sku)
        const product = await this.queryBus.execute(query)

        const variant = product.variants.find((v: any) => v.sku === sku)
        if (variant) {
          priceMap.set(sku, {
            productId: product.id.toString(),
            sku: variant.sku,
            name: `${product.name} - ${variant.name}`,
            price: variant.price
          })
        }
      } catch (error) {
        console.error(`Failed to get price for SKU ${sku}:`, error)
      }
    }

    return priceMap
  }
}
