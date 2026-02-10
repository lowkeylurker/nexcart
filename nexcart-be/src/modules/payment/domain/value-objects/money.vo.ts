export class Money {
  private constructor(
    private readonly amount: number,
    private readonly currency: string
  ) {
    if (amount < 0) {
      throw new Error('Amount cannot be negative')
    }
    if (!currency || currency.length !== 3) {
      throw new Error('Currency must be a 3-letter code')
    }
  }

  static create(amount: number, currency: string = 'VND'): Money {
    return new Money(amount, currency.toUpperCase())
  }

  getAmount(): number {
    return this.amount
  }

  getCurrency(): string {
    return this.currency
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot add amounts with different currencies')
    }
    return new Money(this.amount + other.amount, this.currency)
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot subtract amounts with different currencies')
    }
    return new Money(this.amount - other.amount, this.currency)
  }
}
