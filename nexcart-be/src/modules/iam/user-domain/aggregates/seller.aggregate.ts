export class Seller {
  private id: string
  private userId: string
  private sellerId: string
  private createdAt: Date
  private updatedAt: Date

  constructor(
    id: string,
    userId: string,
    sellerId: string,
    createdAt: Date,
    updatedAt: Date
  ) {
    this.id = id
    this.userId = userId
    this.sellerId = sellerId
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }

  static create(userId: string, sellerId: string): Seller {
    return new Seller('', userId, sellerId, new Date(), new Date())
  }

  getId(): string {
    return this.id
  }

  getUserId(): string {
    return this.userId
  }

  getSellerId(): string {
    return this.sellerId
  }
}
