export class GetVideoFeedQuery {
  constructor(
    public readonly cursor: string | null,
    public readonly limit: number,
    public readonly sortBy: 'newest' | 'views',
    public readonly userId: string | null
  ) {}
}
