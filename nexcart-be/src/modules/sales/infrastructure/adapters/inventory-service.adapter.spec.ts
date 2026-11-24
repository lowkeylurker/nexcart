import { CommandBus } from '@nestjs/cqrs'

import { InventoryServiceAdapter } from './inventory-service.adapter'

describe('InventoryServiceAdapter', () => {
  it('releases previously reserved SKUs when a subsequent SKU fails', async () => {
    const executed: unknown[] = []
    const executeMock = jest.fn((cmd: { sku: string }) => {
      executed.push(cmd)
      if (
        cmd.constructor.name === 'ReserveStockCommand' &&
        cmd.sku === 'SKU-2'
      ) {
        return Promise.reject(new Error('Insufficient stock for SKU-2'))
      }
      return Promise.resolve(undefined)
    })
    const commandBus = {
      execute: executeMock
    } as unknown as CommandBus

    const adapter = new InventoryServiceAdapter(commandBus)

    await expect(
      adapter.reserveStock([
        { sku: 'SKU-1', amount: 2, reason: 'order-1' },
        { sku: 'SKU-2', amount: 5, reason: 'order-1' }
      ])
    ).rejects.toThrow('Insufficient stock for SKU-2')

    const commandNames = executed.map((c) => (c as object).constructor.name)
    expect(commandNames).toEqual([
      'ReserveStockCommand',
      'ReserveStockCommand',
      'ReleaseStockCommand'
    ])
    expect(
      (executed[2] as { sku: string; quantity?: number; amount?: number }).sku
    ).toBe('SKU-1')
  })
})
