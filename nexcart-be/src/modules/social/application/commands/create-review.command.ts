export class CreateReviewCommand {
  constructor(
    public readonly buyerId: string,
    public readonly productId: number,
    public readonly rating: number,
    public readonly content?: string
  ) {}
}
