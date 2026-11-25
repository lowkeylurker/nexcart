export class UserReadModel {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly name: string,
    readonly avatar: string | null,
    readonly role: string,
    readonly createdAt: Date,
    readonly updatedAt: Date,
    readonly phone: string | null = null
  ) {}
}
