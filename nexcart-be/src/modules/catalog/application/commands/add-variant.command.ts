export class AddVariantCommand {
  constructor(
    public readonly productId: number,
    public readonly sku: string,
    public readonly name: string,
    public readonly attributes: Record<string, string>,
    public readonly priceOverride: number | null,
    public readonly discount: number,
    public readonly imageUrl: string,
    public readonly weight: number,
    public readonly length: number,
    public readonly width: number,
    public readonly height: number
  ) {}
}
