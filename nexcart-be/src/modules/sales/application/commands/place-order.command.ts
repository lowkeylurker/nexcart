export class PlaceOrderCommand {
  constructor(
    public readonly userId: string,
    public readonly cartId: string,
    public readonly idempotencyKey?: string
  ) {}
}
