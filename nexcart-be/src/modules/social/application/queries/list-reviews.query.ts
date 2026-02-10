export class ListReviewsQuery {
  constructor(
    public readonly productId: number,
    public readonly page: number = 1,
    public readonly limit: number = 10
  ) {}
}
