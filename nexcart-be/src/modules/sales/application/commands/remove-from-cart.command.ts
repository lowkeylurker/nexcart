export class RemoveFromCartCommand {
  constructor(
    public readonly cartId: string,
    public readonly sku: string
  ) {}
}
