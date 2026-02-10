export class GetUserProfileCommand {
  constructor(
    readonly userId: string,
    readonly role: string
  ) {}
}
