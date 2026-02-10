export class Buyer {
  private id: string | null
  private userId: string
  private phone: string | null
  private createdAt: Date
  private updatedAt: Date

  constructor(
    id: string | null,
    userId: string,
    phone: string | null,
    createdAt: Date,
    updatedAt: Date
  ) {
    this.id = id
    this.userId = userId
    this.phone = phone
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }

  // Business logic: validate phone format
  static create(userId: string, phone?: string): Buyer {
    return new Buyer(null, userId, phone || null, new Date(), new Date())
  }

  updatePhone(phone: string): void {
    this.phone = phone
    this.updatedAt = new Date()
  }

  getId(): string | null {
    return this.id
  }

  getUserId(): string {
    return this.userId
  }

  getPhone(): string | null {
    return this.phone
  }
}
