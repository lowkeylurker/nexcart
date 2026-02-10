export class InitializePaymentCommand {
  constructor(
    public readonly orderId: string,
    public readonly userId: string,
    public readonly amount: number,
    public readonly currency: string,
    public readonly method: string,
    public readonly idempotencyKey: string
  ) {}
}
