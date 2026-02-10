export class OutOfStockError extends Error {
  constructor(
    public readonly sku: string,
    public readonly requested: number,
    public readonly available: number
  ) {
    super(
      `Out of stock for SKU ${sku}. Requested: ${requested}, Available: ${available}`
    )
    this.name = 'OutOfStockError'
  }
}
