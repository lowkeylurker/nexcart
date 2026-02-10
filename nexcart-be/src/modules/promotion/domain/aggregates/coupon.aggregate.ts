/**
 * Coupon Aggregate Root
 *
 * Represents a promotional coupon in the system.
 * Handles business rules for coupon application, validation, and usage tracking.
 */

import { CouponType } from '@prisma/client'

export interface CouponProps {
  id?: number
  code: string
  type: CouponType
  value: number
  quantity: number
  startDate: Date
  endDate: Date
  isActive: boolean
  minPrice?: number
  maxDiscount?: number
  sellerId?: string
}

export class Coupon {
  private readonly props: CouponProps

  private constructor(props: CouponProps) {
    this.props = props
  }

  static create(props: CouponProps): Coupon {
    // Validate business rules
    if (props.value <= 0) {
      throw new Error('Coupon value must be positive')
    }
    if (props.quantity < 0) {
      throw new Error('Coupon quantity cannot be negative')
    }
    if (props.startDate >= props.endDate) {
      throw new Error('Start date must be before end date')
    }
    return new Coupon(props)
  }

  get id(): number | undefined {
    return this.props.id
  }

  get code(): string {
    return this.props.code
  }

  get type(): CouponType {
    return this.props.type
  }

  get value(): number {
    return this.props.value
  }

  get isActive(): boolean {
    return this.props.isActive
  }

  isValid(): boolean {
    const now = new Date()
    return (
      this.props.isActive &&
      this.props.quantity > 0 &&
      now >= this.props.startDate &&
      now <= this.props.endDate
    )
  }

  canApplyToOrder(orderTotal: number): boolean {
    if (!this.isValid()) return false
    if (this.props.minPrice && orderTotal < this.props.minPrice) return false
    return true
  }

  calculateDiscount(orderTotal: number): number {
    if (!this.canApplyToOrder(orderTotal)) return 0

    let discount = 0
    switch (this.props.type) {
      case 'PERCENTAGE':
        discount = (orderTotal * this.props.value) / 100
        break
      case 'FIXED':
        discount = this.props.value
        break
      case 'FREE_SHIPPING':
        // Shipping discount handled separately
        return 0
      default:
        discount = this.props.value
    }

    // Apply max discount cap if set
    if (this.props.maxDiscount && discount > this.props.maxDiscount) {
      discount = this.props.maxDiscount
    }

    // Discount cannot exceed order total
    return Math.min(discount, orderTotal)
  }

  use(): void {
    if (this.props.quantity <= 0) {
      throw new Error('Coupon is no longer available')
    }
    this.props.quantity--
  }

  deactivate(): void {
    this.props.isActive = false
  }

  toJSON(): CouponProps {
    return { ...this.props }
  }
}
