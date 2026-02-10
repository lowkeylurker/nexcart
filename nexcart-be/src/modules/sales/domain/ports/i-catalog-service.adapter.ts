import { ProductPriceInfo } from '../services/order-domain.service'

export interface ICatalogServiceAdapter {
  getProductPrices(skus: string[]): Promise<Map<string, ProductPriceInfo>>
}
