import { Seller } from '../../user-domain/aggregates/seller.aggregate'

export interface ISellerRepository {
  save(seller: Seller): Promise<Seller>
  findById(id: string): Promise<Seller | null>
  findByUserId(userId: string): Promise<Seller | null>
  findBySellerId(sellerId: string): Promise<Seller | null>
}
