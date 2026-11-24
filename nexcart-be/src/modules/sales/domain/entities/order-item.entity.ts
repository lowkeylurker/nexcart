import { Money } from '../value-objects/money.vo'

export class OrderItem {
  constructor(
    private readonly id: string,
    private readonly productId: string,
    private readonly sku: string,
    private readonly productName: string,
    private readonly unitPrice: Money,
    private readonly quantity: number,
    private readonly createdAt: Date,
    private readonly variantId?: number
  ) {
    if (quantity <= 0) {
      throw new Error('Quantity must be positive')
    }
  }

  getVariantId(): number | undefined {
    return this.variantId
  }

  getId(): string {
    return this.id
  }

  getProductId(): string {
    return this.productId
  }

  getSku(): string {
    return this.sku
  }

  getProductName(): string {
    return this.productName
  }

  getUnitPrice(): Money {
    return this.unitPrice
  }

  getQuantity(): number {
    return this.quantity
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getSubtotal(): Money {
    return this.unitPrice.multiply(this.quantity)
  }

  static create(
    productId: string,
    sku: string,
    productName: string,
    unitPrice: Money,
    quantity: number,
    variantId?: number
  ): OrderItem {
    return new OrderItem(
      crypto.randomUUID(),
      productId,
      sku,
      productName,
      unitPrice,
      quantity,
      new Date(),
      variantId
    )
  }
}
