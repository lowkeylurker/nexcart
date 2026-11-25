import { InventoryServiceAdapter } from './inventory-service.adapter'
import { InventoryService } from '../../../inventory/inventory.service'

describe('InventoryServiceAdapter', () => {
  it('releases previously reserved SKUs when a subsequent SKU fails', async () => {
    const reserveStock = jest.fn((sku: string) => {
      if (sku === 'SKU-2') {
        return Promise.reject(new Error('Insufficient stock for SKU-2'))
      }
      return Promise.resolve(undefined)
    })
    const releaseStock = jest.fn().mockResolvedValue(undefined)
    const confirmSale = jest.fn().mockResolvedValue(undefined)

    const inventoryService = {
      reserveStock,
      releaseStock,
      confirmSale
    } as unknown as InventoryService

    const adapter = new InventoryServiceAdapter(inventoryService)

    await expect(
      adapter.reserveStock([
        { sku: 'SKU-1', amount: 2, reason: 'order-1' },
        { sku: 'SKU-2', amount: 5, reason: 'order-1' }
      ])
    ).rejects.toThrow('Insufficient stock for SKU-2')

    expect(reserveStock).toHaveBeenCalledTimes(2)
    expect(releaseStock).toHaveBeenCalledTimes(1)
    expect(releaseStock).toHaveBeenCalledWith(
      'SKU-1',
      2,
      'Compensating release: order-1'
    )
  })
})
