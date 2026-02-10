export class HandleWebhookCommand {
  constructor(
    public readonly provider: string,
    public readonly payload: unknown,
    public readonly headers: Record<string, string | string[] | undefined>
  ) {}
}
