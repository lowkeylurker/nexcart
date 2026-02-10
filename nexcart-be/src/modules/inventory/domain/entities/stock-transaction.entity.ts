export enum StockTransactionType {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
  RESERVED = 'RESERVED',
  SOLD = 'SOLD',
  RELEASED = 'RELEASED'
}

export class StockTransaction {
  constructor(
    private readonly id: string,
    private readonly inventoryItemId: string,
    private readonly type: StockTransactionType,
    private readonly delta: number,
    private readonly reason: string | null,
    private readonly createdAt: Date
  ) {}

  getId(): string {
    return this.id
  }

  getInventoryItemId(): string {
    return this.inventoryItemId
  }

  getType(): StockTransactionType {
    return this.type
  }

  getDelta(): number {
    return this.delta
  }

  getReason(): string | null {
    return this.reason
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  static create(
    inventoryItemId: string,
    type: StockTransactionType,
    delta: number,
    reason?: string
  ): StockTransaction {
    return new StockTransaction(
      crypto.randomUUID(),
      inventoryItemId,
      type,
      delta,
      reason || null,
      new Date()
    )
  }
}
