import { ShippingMethod } from '@prisma/client'

export class PlaceOrderCommand {
  constructor(
    public readonly userId: string,
    public readonly cartId: string,
    public readonly idempotencyKey?: string,
    public readonly buyerAddressId?: number,
    public readonly shippingMethod?: ShippingMethod,
    public readonly shippingFee?: number,
    public readonly note?: string
  ) {}
}
