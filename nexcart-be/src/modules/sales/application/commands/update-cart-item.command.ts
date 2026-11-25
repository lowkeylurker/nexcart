export class UpdateCartItemCommand {
  constructor(
    public readonly cartId: string,
    public readonly sku: string,
    public readonly quantity: number,
    public readonly userId?: string
  ) {}
}
