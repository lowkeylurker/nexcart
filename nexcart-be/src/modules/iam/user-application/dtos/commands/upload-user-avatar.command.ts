export class UploadUserAvatarCommand {
  constructor(
    readonly userId: string,
    readonly role: string,
    readonly avatarUrl: string
  ) {}
}
