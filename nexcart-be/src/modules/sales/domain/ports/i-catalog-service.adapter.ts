import { type Prisma } from '@prisma/client'

import { ProductPriceInfo } from '../services/order-domain.service'

export interface ICatalogServiceAdapter {
  getProductPrices(
    skus: string[],
    tx?: Prisma.TransactionClient
  ): Promise<Map<string, ProductPriceInfo>>
}
