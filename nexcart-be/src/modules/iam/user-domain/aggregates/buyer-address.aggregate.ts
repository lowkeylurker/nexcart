import { Address } from '~/modules/shared/domain/value-objects/address.value-object'

export class BuyerAddress {
  private id: number
  private buyerId: string
  private address: Address
  private isDefault: boolean
  private createdAt: Date
  private updatedAt: Date

  constructor(
    id: number,
    buyerId: string,
    address: Address,
    isDefault: boolean,
    createdAt: Date,
    updatedAt: Date
  ) {
    this.id = id
    this.buyerId = buyerId
    this.address = address
    this.isDefault = isDefault
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }

  static create(
    buyerId: string,
    address: Address,
    isDefault: boolean = false
  ): BuyerAddress {
    return new BuyerAddress(
      new Date().getTime(), // Using timestamp as temporary ID
      buyerId,
      address,
      isDefault,
      new Date(),
      new Date()
    )
  }

  setAsDefault(): void {
    this.isDefault = true
  }

  unsetAsDefault(): void {
    this.isDefault = false
  }

  getId(): number | null {
    return this.id
  }

  getBuyerId(): string {
    return this.buyerId
  }

  getAddress(): Address {
    return this.address
  }

  isDefaultAddress(): boolean {
    return this.isDefault
  }
}
