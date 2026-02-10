export class Brand {
  constructor(
    private readonly _id: number,
    private readonly _name: string,
    private readonly _slug: string
  ) {}

  get id(): number {
    return this._id
  }

  get name(): string {
    return this._name
  }

  get slug(): string {
    return this._slug
  }
}
