export class ReserveStockCommand {
  constructor(
    public readonly sku: string,
    public readonly amount: number,
    public readonly reason?: string
  ) {}
}
