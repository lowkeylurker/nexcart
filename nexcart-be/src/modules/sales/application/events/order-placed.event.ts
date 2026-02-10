export class OrderPlacedEvent {
  constructor(
    public readonly orderId: string,
    public readonly orderNumber: string,
    public readonly userId: string,
    public readonly totalAmount: number
  ) {}
}
