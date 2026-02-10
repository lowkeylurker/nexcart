import { Product } from '../aggregates/product.aggregate'

export interface IProductRepository {
  save(product: Product): Promise<Product>
  findById(id: number): Promise<Product | null>
  findBySlug(slug: string): Promise<Product | null>
  findBySellerId(sellerId: string): Promise<Product[]>
  findAll(filters?: {
    categoryId?: number
    brandId?: number
    status?: string
    page?: number
    limit?: number
  }): Promise<Product[]>
  count(filters?: {
    categoryId?: number
    brandId?: number
    status?: string
  }): Promise<number>
}
