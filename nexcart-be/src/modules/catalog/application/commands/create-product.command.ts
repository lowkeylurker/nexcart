export class CreateProductCommand {
  constructor(
    public readonly name: string,
    public readonly slug: string,
    public readonly description: string,
    public readonly price: number,
    public readonly images: string[],
    public readonly categoryId: number,
    public readonly brandId: number,
    public readonly sellerId: string,
    public readonly thumbnailUrl: string,
    public readonly sku: string,
    public readonly variants: Array<{
      sku: string
      name: string
      attributes: Record<string, string>
      priceOverride: number | null
      discount: number
      imageUrl: string
      weight: number
      length: number
      width: number
      height: number
    }>
  ) {}
}
