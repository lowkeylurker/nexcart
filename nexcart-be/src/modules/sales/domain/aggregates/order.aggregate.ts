import { ShippingMethod } from '@prisma/client'

import { OrderItem } from '../entities/order-item.entity'
import { Money } from '../value-objects/money.vo'

export interface OrderPersistenceMetadata {
  buyerId: string
  shopId: number
  buyerAddressId: number
  shippingMethod: ShippingMethod
  shippingFee: number
  note?: string
  idempotencyKey?: string
  checkoutFingerprint?: string
  codInitExpiresAt?: Date
  codInitialized?: boolean
}

export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED'
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED'
}

export class Order {
  private items: OrderItem[] = []

  constructor(
    private readonly id: string,
    private readonly orderNumber: string,
    private readonly userId: string,
    private totalAmount: Money,
    private status: OrderStatus,
    private paymentStatus: PaymentStatus,
    private readonly createdAt: Date,
    private updatedAt: Date,
    private orderMetadata?: OrderPersistenceMetadata
  ) {}

  getId(): string {
    return this.id
  }

  getOrderNumber(): string {
    return this.orderNumber
  }

  getUserId(): string {
    return this.userId
  }

  getTotalAmount(): Money {
    return this.totalAmount
  }

  getStatus(): OrderStatus {
    return this.status
  }

  getPaymentStatus(): PaymentStatus {
    return this.paymentStatus
  }

  getItems(): OrderItem[] {
    return [...this.items]
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getUpdatedAt(): Date {
    return this.updatedAt
  }

  addItem(
    productId: string,
    sku: string,
    productName: string,
    unitPrice: Money,
    quantity: number,
    variantId?: number
  ): void {
    const item = OrderItem.create(
      productId,
      sku,
      productName,
      unitPrice,
      quantity,
      variantId
    )
    this.items.push(item)
    this.calculateTotal()
  }

  setOrderMetadata(metadata: OrderPersistenceMetadata): void {
    this.orderMetadata = metadata
    this.calculateTotal()
  }

  getOrderMetadata(): OrderPersistenceMetadata | undefined {
    return this.orderMetadata
  }

  calculateTotal(): void {
    const shippingFee = this.orderMetadata?.shippingFee ?? 0
    if (this.items.length === 0) {
      this.totalAmount = new Money(shippingFee)
      return
    }

    let total = new Money(shippingFee)
    for (const item of this.items) {
      total = total.add(item.getSubtotal())
    }
    this.totalAmount = total
    this.updatedAt = new Date()
  }

  markAsPaid(): void {
    if (this.paymentStatus === PaymentStatus.PAID) {
      throw new Error('Order is already paid')
    }

    if (this.status === OrderStatus.CANCELLED) {
      throw new Error('Cannot mark cancelled order as paid')
    }

    this.paymentStatus = PaymentStatus.PAID
    this.status = OrderStatus.PAID
    this.updatedAt = new Date()
  }

  cancel(): void {
    if (this.status === OrderStatus.PAID) {
      throw new Error('Cannot cancel paid order')
    }

    if (this.status === OrderStatus.COMPLETED) {
      throw new Error('Cannot cancel completed order')
    }

    if (this.status === OrderStatus.CANCELLED) {
      throw new Error('Order is already cancelled')
    }

    this.status = OrderStatus.CANCELLED
    this.updatedAt = new Date()
  }

  complete(): void {
    if (this.status !== OrderStatus.PAID) {
      throw new Error('Only paid orders can be completed')
    }

    this.status = OrderStatus.COMPLETED
    this.updatedAt = new Date()
  }

  refund(): void {
    if (this.paymentStatus !== PaymentStatus.PAID) {
      throw new Error('Can only refund paid orders')
    }

    this.paymentStatus = PaymentStatus.REFUNDED
    this.status = OrderStatus.CANCELLED
    this.updatedAt = new Date()
  }

  static create(userId: string, orderNumber: string): Order {
    const now = new Date()
    return new Order(
      crypto.randomUUID(),
      orderNumber,
      userId,
      Money.zero(),
      OrderStatus.PENDING_PAYMENT,
      PaymentStatus.UNPAID,
      now,
      now
    )
  }

  setItems(items: OrderItem[]): void {
    this.items = items
  }
}
