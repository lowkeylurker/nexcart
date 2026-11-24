import { PaymentCompletedEvent } from '../events/payment-completed.event'
import { PaymentFailedEvent } from '../events/payment-failed.event'
import { PaymentRefundedEvent } from '../events/payment-refunded.event'
import { Money } from '../value-objects/money.vo'

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED'
}

export enum PaymentMethod {
  STRIPE = 'STRIPE',
  MOMO = 'MOMO',
  COD = 'COD'
}

export class Payment {
  private id: string
  private orderId: string
  private userId: string
  private amount: Money
  private status: PaymentStatus
  private method: PaymentMethod
  private createdAt: Date
  private updatedAt: Date
  private transactionId: string | null
  private paidAt: Date | null
  private domainEvents: any[] = []

  constructor(
    id: string,
    orderId: string,
    userId: string,
    amount: Money,
    status: PaymentStatus,
    method: PaymentMethod,
    createdAt: Date,
    updatedAt: Date,
    transactionId: string | null = null,
    paidAt: Date | null = null
  ) {
    this.id = id
    this.orderId = orderId
    this.userId = userId
    this.amount = amount
    this.status = status
    this.method = method
    this.createdAt = createdAt
    this.updatedAt = updatedAt
    this.transactionId = transactionId
    this.paidAt = paidAt
  }

  static create(
    orderId: string,
    userId: string,
    amount: Money,
    method: PaymentMethod
  ): Payment {
    return new Payment(
      '', // ID will be set by repository
      orderId,
      userId,
      amount,
      PaymentStatus.PENDING,
      method,
      new Date(),
      new Date()
    )
  }

  // Business logic
  complete(gatewayTransactionId?: string): void {
    if (this.status !== PaymentStatus.PENDING) {
      throw new Error('Only pending payments can be completed')
    }

    this.status = PaymentStatus.COMPLETED
    this.transactionId = gatewayTransactionId ?? this.transactionId ?? null
    this.paidAt = new Date()
    this.updatedAt = this.paidAt

    this.addDomainEvent(
      new PaymentCompletedEvent(
        this.id,
        this.orderId,
        this.userId,
        this.amount.getAmount(),
        this.amount.getCurrency(),
        new Date()
      )
    )
  }

  fail(reason: string): void {
    if (this.status === PaymentStatus.COMPLETED) {
      throw new Error('Cannot fail a completed payment')
    }

    this.status = PaymentStatus.FAILED
    this.updatedAt = new Date()

    this.addDomainEvent(
      new PaymentFailedEvent(this.id, this.orderId, reason, new Date())
    )
  }

  refund(): void {
    if (this.status !== PaymentStatus.COMPLETED) {
      throw new Error('Only completed payments can be refunded')
    }

    this.status = PaymentStatus.REFUNDED
    this.updatedAt = new Date()

    this.addDomainEvent(
      new PaymentRefundedEvent(
        this.id,
        this.orderId,
        this.amount.getAmount(),
        new Date()
      )
    )
  }

  canBeRefunded(): boolean {
    return this.status === PaymentStatus.COMPLETED
  }

  isPending(): boolean {
    return this.status === PaymentStatus.PENDING
  }

  isCompleted(): boolean {
    return this.status === PaymentStatus.COMPLETED
  }

  // Getters
  getId(): string {
    return this.id
  }

  getOrderId(): string {
    return this.orderId
  }

  getUserId(): string {
    return this.userId
  }

  getAmount(): Money {
    return this.amount
  }

  getStatus(): PaymentStatus {
    return this.status
  }

  getMethod(): PaymentMethod {
    return this.method
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getUpdatedAt(): Date {
    return this.updatedAt
  }

  getTransactionId(): string | null {
    return this.transactionId
  }

  getPaidAt(): Date | null {
    return this.paidAt
  }

  // Domain events management
  private addDomainEvent(event: any): void {
    this.domainEvents.push(event)
  }

  getDomainEvents(): any[] {
    return this.domainEvents
  }

  clearDomainEvents(): void {
    this.domainEvents = []
  }
}
