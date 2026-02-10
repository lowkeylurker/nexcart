export class AddToCartCommand {
  constructor(
    public readonly userId: string | null,
    public readonly sessionId: string | null,
    public readonly productId: string,
    public readonly sku: string,
    public readonly quantity: number
  ) {}
}
