export class Money {
  private readonly _amount: number
  private readonly _currency: string

  private constructor(amount: number, currency: string = 'VND') {
    if (amount < 0) {
      throw new Error('Money amount cannot be negative')
    }
    if (!Number.isFinite(amount)) {
      throw new Error('Money amount must be a finite number')
    }
    this._amount = Math.round(amount)
    this._currency = currency
  }

  static zero(currency: string = 'VND'): Money {
    return new Money(0, currency)
  }

  static from(amount: number, currency: string = 'VND'): Money {
    return new Money(amount, currency)
  }

  get amount(): number {
    return this._amount
  }

  get currency(): string {
    return this._currency
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other)
    return new Money(this._amount + other._amount, this._currency)
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other)
    return new Money(this._amount - other._amount, this._currency)
  }

  multiply(factor: number): Money {
    if (!Number.isFinite(factor)) {
      throw new Error('Multiplier must be a finite number')
    }
    return new Money(this._amount * factor, this._currency)
  }

  equals(other: Money): boolean {
    return this._amount === other._amount && this._currency === other._currency
  }

  greaterThan(other: Money): boolean {
    this.ensureSameCurrency(other)
    return this._amount > other._amount
  }

  lessThan(other: Money): boolean {
    this.ensureSameCurrency(other)
    return this._amount < other._amount
  }

  private ensureSameCurrency(other: Money): void {
    if (this._currency !== other._currency) {
      throw new Error(
        `Currency mismatch: ${this._currency} vs ${other._currency}`
      )
    }
  }
}
