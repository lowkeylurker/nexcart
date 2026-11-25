export class ListProductsQuery {
  constructor(
    public readonly categoryId?: number,
    public readonly brandId?: number,
    public readonly status?: string,
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly search?: string
  ) {}
}
