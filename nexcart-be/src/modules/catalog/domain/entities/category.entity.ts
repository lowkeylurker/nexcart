export class Category {
  constructor(
    private readonly _id: number,
    private readonly _name: string,
    private readonly _slug: string,
    private readonly _description: string | null,
    private readonly _parentId: number | null,
    private readonly _isLeaf: boolean,
    private readonly _thumbnailUrl: string | null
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

  get description(): string | null {
    return this._description
  }

  get parentId(): number | null {
    return this._parentId
  }

  get isLeaf(): boolean {
    return this._isLeaf
  }

  get thumbnailUrl(): string | null {
    return this._thumbnailUrl
  }

  isRoot(): boolean {
    return this._parentId === null
  }
}
