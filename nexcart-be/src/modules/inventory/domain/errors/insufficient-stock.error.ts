export class InsufficientStockDomainError extends Error {
  constructor(
    public readonly sku: string,
    public readonly requested: number,
    public readonly available: number
  ) {
    super(
      `Insufficient stock for SKU ${sku}. Requested: ${requested}, Available: ${available}`
    )
    this.name = 'InsufficientStockDomainError'
  }
}
