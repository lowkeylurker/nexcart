export class GetProductDetailsQuery {
  constructor(
    public readonly productId?: number,
    public readonly slug?: string
  ) {
    if (!productId && !slug) {
      throw new Error('Either productId or slug must be provided')
    }
  }
}
