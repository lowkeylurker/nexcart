import { CartItem } from '../entities/cart-item.entity'

export enum CartStatus {
  ACTIVE = 'ACTIVE',
  MERGED = 'MERGED',
  CHECKOUT = 'CHECKOUT'
}

export class Cart {
  private items: CartItem[] = []

  constructor(
    private readonly id: string,
    private userId: string | null,
    private sessionId: string | null,
    private status: CartStatus,
    private readonly createdAt: Date,
    private updatedAt: Date
  ) {}

  getId(): string {
    return this.id
  }

  getUserId(): string | null {
    return this.userId
  }

  getSessionId(): string | null {
    return this.sessionId
  }

  getStatus(): CartStatus {
    return this.status
  }

  getItems(): CartItem[] {
    return [...this.items]
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getUpdatedAt(): Date {
    return this.updatedAt
  }

  addItem(productId: string, sku: string, quantity: number): void {
    const existingItem = this.items.find((item) => item.getSku() === sku)

    if (existingItem) {
      existingItem.increaseQuantity(quantity)
    } else {
      const newItem = CartItem.create(productId, sku, quantity)
      this.items.push(newItem)
    }

    this.updatedAt = new Date()
  }

  removeItem(sku: string): void {
    this.items = this.items.filter((item) => item.getSku() !== sku)
    this.updatedAt = new Date()
  }

  updateItemQuantity(sku: string, quantity: number): void {
    const item = this.items.find((item) => item.getSku() === sku)
    if (!item) {
      throw new Error(`Item with SKU ${sku} not found in cart`)
    }

    if (quantity <= 0) {
      this.removeItem(sku)
    } else {
      item.updateQuantity(quantity)
    }

    this.updatedAt = new Date()
  }

  clear(): void {
    this.items = []
    this.updatedAt = new Date()
  }

  isEmpty(): boolean {
    return this.items.length === 0
  }

  markAsCheckout(): void {
    if (this.isEmpty()) {
      throw new Error('Cannot checkout an empty cart')
    }
    this.status = CartStatus.CHECKOUT
    this.updatedAt = new Date()
  }

  merge(guestCart: Cart): void {
    if (this.userId === null) {
      throw new Error('Cannot merge into a guest cart')
    }

    for (const guestItem of guestCart.getItems()) {
      this.addItem(
        guestItem.getProductId(),
        guestItem.getSku(),
        guestItem.getQuantity()
      )
    }

    guestCart.status = CartStatus.MERGED
    guestCart.updatedAt = new Date()
    this.updatedAt = new Date()
  }

  assignToUser(userId: string): void {
    if (this.userId !== null) {
      throw new Error('Cart already assigned to a user')
    }
    this.userId = userId
    this.sessionId = null
    this.updatedAt = new Date()
  }

  static createForUser(userId: string): Cart {
    const now = new Date()
    return new Cart(
      crypto.randomUUID(),
      userId,
      null,
      CartStatus.ACTIVE,
      now,
      now
    )
  }

  static createForGuest(sessionId: string): Cart {
    const now = new Date()
    return new Cart(
      crypto.randomUUID(),
      null,
      sessionId,
      CartStatus.ACTIVE,
      now,
      now
    )
  }

  setItems(items: CartItem[]): void {
    this.items = items
  }
}
