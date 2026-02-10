export class AdjustStockCommand {
  constructor(
    public readonly sku: string,
    public readonly delta: number,
    public readonly reason: string
  ) {}
}
