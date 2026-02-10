export class ReleaseStockCommand {
  constructor(
    public readonly sku: string,
    public readonly amount: number,
    public readonly reason?: string
  ) {}
}
