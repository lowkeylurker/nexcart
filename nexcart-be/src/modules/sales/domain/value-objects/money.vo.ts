export class Money {
  private readonly amount: number
  private readonly currency: string

  constructor(amount: number, currency: string = 'VND') {
    if (amount < 0) {
      throw new Error('Amount cannot be negative')
    }
    this.amount = amount
    this.currency = currency
  }

  getAmount(): number {
    return this.amount
  }

  getCurrency(): string {
    return this.currency
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot add money with different currencies')
    }
    return new Money(this.amount + other.amount, this.currency)
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot subtract money with different currencies')
    }
    return new Money(this.amount - other.amount, this.currency)
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency)
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency
  }

  isGreaterThan(other: Money): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare money with different currencies')
    }
    return this.amount > other.amount
  }

  isZero(): boolean {
    return this.amount === 0
  }

  static zero(currency: string = 'VND'): Money {
    return new Money(0, currency)
  }
}
