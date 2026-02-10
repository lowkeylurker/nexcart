import { BuyerAddress } from '../../user-domain/aggregates/buyer-address.aggregate'

export interface IBuyerAddressRepository {
  save(address: BuyerAddress): Promise<BuyerAddress>
  findById(id: number): Promise<BuyerAddress | null>
  findDefaultByBuyerId(buyerId: string): Promise<BuyerAddress | null>
  findAllByBuyerId(buyerId: string): Promise<BuyerAddress[]>
  updateIsDefault(id: number, isDefault: boolean): Promise<void>
  delete(id: number): Promise<void>
}
