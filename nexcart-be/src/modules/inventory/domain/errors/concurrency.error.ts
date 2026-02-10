export class ConcurrencyError extends Error {
  constructor(
    public readonly entityId: string,
    public readonly expectedVersion: number
  ) {
    super(
      `Concurrency conflict for entity ${entityId}. Expected version: ${expectedVersion}`
    )
    this.name = 'ConcurrencyError'
  }
}
