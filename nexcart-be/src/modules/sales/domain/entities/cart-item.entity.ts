export class CartItem {
  constructor(
    private readonly id: string,
    private readonly productId: string,
    private readonly sku: string,
    private quantity: number,
    private readonly addedAt: Date
  ) {
    if (quantity <= 0) {
      throw new Error('Quantity must be positive')
    }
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

  getQuantity(): number {
    return this.quantity
  }

  getAddedAt(): Date {
    return this.addedAt
  }

  increaseQuantity(amount: number): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }
    this.quantity += amount
  }

  decreaseQuantity(amount: number): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }
    if (this.quantity < amount) {
      throw new Error('Cannot decrease quantity below zero')
    }
    this.quantity -= amount
  }

  updateQuantity(newQuantity: number): void {
    if (newQuantity <= 0) {
      throw new Error('Quantity must be positive')
    }
    this.quantity = newQuantity
  }

  static create(productId: string, sku: string, quantity: number): CartItem {
    return new CartItem(
      crypto.randomUUID(),
      productId,
      sku,
      quantity,
      new Date()
    )
  }
}
