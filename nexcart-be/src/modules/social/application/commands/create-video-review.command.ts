export class CreateVideoReviewCommand {
  constructor(
    public readonly userId: string,
    public readonly productId: number,
    public readonly videoUrl: string,
    public readonly thumbnailUrl: string,
    public readonly storageKey: string,
    public readonly duration: number,
    public readonly caption: string | null
  ) {}
}
