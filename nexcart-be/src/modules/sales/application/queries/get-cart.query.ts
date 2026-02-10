export class GetCartQuery {
  constructor(
    public readonly userId?: string,
    public readonly sessionId?: string,
    public readonly cartId?: string
  ) {}
}
