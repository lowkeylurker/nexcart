export class CreateInventoryItemCommand {
  constructor(
    public readonly productId: string,
    public readonly sku: string,
    public readonly initialQuantity: number = 0,
    public readonly location?: string
  ) {}
}
