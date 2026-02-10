import {
  StockTransaction,
  StockTransactionType
} from '../entities/stock-transaction.entity'
import { InsufficientStockDomainError } from '../errors/insufficient-stock.error'

export class InventoryItem {
  private transactions: StockTransaction[] = []

  constructor(
    private readonly id: string,
    private readonly productId: string,
    private readonly sku: string,
    private quantity: number,
    private reserved: number,
    private version: number,
    private location: string | null,
    private readonly createdAt: Date,
    private updatedAt: Date
  ) {}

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

  getReserved(): number {
    return this.reserved
  }

  getVersion(): number {
    return this.version
  }

  getLocation(): string | null {
    return this.location
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getUpdatedAt(): Date {
    return this.updatedAt
  }

  getTransactions(): StockTransaction[] {
    return this.transactions
  }

  getAvailableQuantity(): number {
    return this.quantity - this.reserved
  }

  /**
   * Add stock to inventory (e.g., incoming shipment)
   */
  addStock(amount: number, reason?: string): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }

    this.quantity += amount
    this.version += 1
    this.updatedAt = new Date()

    const transaction = StockTransaction.create(
      this.id,
      StockTransactionType.INBOUND,
      amount,
      reason
    )
    this.transactions.push(transaction)
  }

  /**
   * Reserve stock for a cart (not yet sold)
   * Throws InsufficientStockDomainError if not enough available stock
   */
  reserveStock(amount: number, reason?: string): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }

    const available = this.getAvailableQuantity()
    if (available < amount) {
      throw new InsufficientStockDomainError(this.sku, amount, available)
    }

    this.reserved += amount
    this.version += 1
    this.updatedAt = new Date()

    const transaction = StockTransaction.create(
      this.id,
      StockTransactionType.RESERVED,
      amount,
      reason
    )
    this.transactions.push(transaction)
  }

  /**
   * Release reserved stock (e.g., cart abandoned or item removed from cart)
   */
  releaseStock(amount: number, reason?: string): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }

    if (this.reserved < amount) {
      throw new Error(
        `Cannot release ${amount} items. Only ${this.reserved} items are reserved`
      )
    }

    this.reserved -= amount
    this.version += 1
    this.updatedAt = new Date()

    const transaction = StockTransaction.create(
      this.id,
      StockTransactionType.RELEASED,
      -amount,
      reason
    )
    this.transactions.push(transaction)
  }

  /**
   * Confirm sale (order paid) - decreases both quantity and reserved
   */
  confirmSale(amount: number, reason?: string): void {
    if (amount <= 0) {
      throw new Error('Amount must be positive')
    }

    if (this.reserved < amount) {
      throw new Error(
        `Cannot confirm sale of ${amount} items. Only ${this.reserved} items are reserved`
      )
    }

    if (this.quantity < amount) {
      throw new Error(
        `Cannot confirm sale of ${amount} items. Only ${this.quantity} items in stock`
      )
    }

    this.quantity -= amount
    this.reserved -= amount
    this.version += 1
    this.updatedAt = new Date()

    const transaction = StockTransaction.create(
      this.id,
      StockTransactionType.SOLD,
      -amount,
      reason
    )
    this.transactions.push(transaction)
  }

  /**
   * Adjust stock manually (admin operation)
   */
  adjustStock(delta: number, reason: string): void {
    if (delta === 0) {
      throw new Error('Delta cannot be zero')
    }

    const newQuantity = this.quantity + delta
    if (newQuantity < this.reserved) {
      throw new Error(
        `Cannot reduce stock below reserved amount. New quantity: ${newQuantity}, Reserved: ${this.reserved}`
      )
    }

    this.quantity = newQuantity
    this.version += 1
    this.updatedAt = new Date()

    const transaction = StockTransaction.create(
      this.id,
      delta > 0 ? StockTransactionType.INBOUND : StockTransactionType.OUTBOUND,
      delta,
      reason
    )
    this.transactions.push(transaction)
  }

  /**
   * Factory method to create a new inventory item
   */
  static create(
    productId: string,
    sku: string,
    location?: string
  ): InventoryItem {
    const now = new Date()
    return new InventoryItem(
      crypto.randomUUID(),
      productId,
      sku,
      0,
      0,
      0,
      location || null,
      now,
      now
    )
  }

  /**
   * Increment version (used by repository after successful save)
   */
  incrementVersion(): void {
    this.version += 1
  }
}
