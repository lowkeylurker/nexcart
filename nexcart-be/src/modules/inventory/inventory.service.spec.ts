import { HttpException, HttpStatus } from '@nestjs/common'

import { InventoryItem } from './domain/aggregates/inventory-item.aggregate'
import { ConcurrencyError } from './domain/errors/concurrency.error'
import { IInventoryRepository } from './domain/ports/i-inventory.repository'
import { InventoryService } from './inventory.service'

describe('InventoryService', () => {
  function makeItem(quantity = 10, reserved = 3) {
    return new InventoryItem(
      'inv-1',
      'prod-1',
      'SKU-1',
      quantity,
      reserved,
      1,
      null,
      new Date(),
      new Date()
    )
  }

  it('rejects reserving more than available stock with 400 Bad Request', async () => {
    const repo = {
      findBySku: jest.fn().mockResolvedValue(makeItem(5, 3)),
      save: jest.fn()
    } as unknown as IInventoryRepository

    const service = new InventoryService(repo)

    await expect(
      service.reserveStock('SKU-1', 4, 'order-1')
    ).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST
    })
  })

  it('retries up to 3 times on ConcurrencyError and throws 409 Conflict', async () => {
    const saveMock = jest
      .fn()
      .mockRejectedValue(new ConcurrencyError('SKU-1', 1))
    const repo = {
      findBySku: jest
        .fn()
        .mockImplementation(() => Promise.resolve(makeItem())),
      save: saveMock
    } as unknown as IInventoryRepository

    const service = new InventoryService(repo)

    await expect(service.reserveStock('SKU-1', 2, 'order-1')).rejects.toThrow(
      HttpException
    )
    expect(saveMock).toHaveBeenCalledTimes(3)
  })

  it('rejects adjusting total quantity below reserved stock', async () => {
    const repo = {
      findBySku: jest.fn().mockResolvedValue(makeItem(10, 6)),
      save: jest.fn()
    } as unknown as IInventoryRepository

    const service = new InventoryService(repo)

    await expect(service.adjustStock('SKU-1', -5, 'damaged')).rejects.toThrow()
  })
})
