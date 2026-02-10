export class SyncUserCommand {
  constructor(
    public readonly clerkId: string,
    public readonly email: string,
    public readonly name?: string,
    public readonly avatar?: string,
    public readonly role?: string
  ) {}
}
