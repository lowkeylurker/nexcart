import { Buyer } from '../../user-domain/aggregates/buyer.aggregate'

export interface IBuyerRepository {
  save(buyer: Buyer): Promise<Buyer>
  findById(id: string): Promise<Buyer | null>
  findByUserId(userId: string): Promise<Buyer | null>
}
