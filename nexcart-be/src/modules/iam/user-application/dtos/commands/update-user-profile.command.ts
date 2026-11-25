export class UpdateUserProfileCommand {
  constructor(
    readonly userId: string,
    readonly role: string,
    readonly name?: string,
    readonly avatar?: string,
    readonly defaultBuyerAddressId?: number,
    readonly phone?: string
  ) {}
}
