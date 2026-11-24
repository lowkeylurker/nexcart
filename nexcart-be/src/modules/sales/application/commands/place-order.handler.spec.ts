import { BadRequestException, HttpException } from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { ShippingMethod } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { PlaceOrderCommand } from './place-order.command'
import { PlaceOrderHandler } from './place-order.handler'
import { Cart, CartStatus } from '../../domain/aggregates/cart.aggregate'
import { Order } from '../../domain/aggregates/order.aggregate'
import { ICartRepository } from '../../domain/ports/i-cart.repository'
import { ICatalogServiceAdapter } from '../../domain/ports/i-catalog-service.adapter'
import { IInventoryServiceAdapter } from '../../domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from '../../domain/ports/i-order.repository'

describe('PlaceOrderHandler', () => {
  function makeCart(skus = ['SKU-1']): Cart {
    const cart = new Cart(
      'cart-1',
      'clerk_1',
      null,
      CartStatus.ACTIVE,
      new Date(),
      new Date()
    )
    skus.forEach((sku, idx) => cart.addItem(`${idx + 1}`, sku, idx + 1))
    return cart
  }

  function makePriceMap(entries: Array<[string, string]>) {
    const map = new Map()
    entries.forEach(([sku, sellerId], idx) => {
      map.set(sku, {
        productId: `${idx + 1}`,
        variantId: idx + 1,
        sellerId,
        shopId: 10,
        sku,
        name: `Product ${sku}`,
        price: 100000
      })
    })
    return map
  }

  function setup(options?: {
    cart?: Cart | null
    prices?: Map<string, unknown>
    buyer?: unknown
    createOrderError?: Error
  }) {
    const saveCartMock = jest.fn().mockResolvedValue(undefined)
    const cartRepository = {
      findById: jest
        .fn()
        .mockResolvedValue(
          options && 'cart' in options ? options.cart : makeCart()
        ),
      save: saveCartMock
    } as unknown as ICartRepository

    const createOrderMock = options?.createOrderError
      ? jest.fn().mockRejectedValue(options.createOrderError)
      : jest.fn((order: Order) => Promise.resolve(order))
    const orderRepository = {
      create: createOrderMock
    } as unknown as IOrderRepository

    const reserveStockMock = jest.fn().mockResolvedValue(undefined)
    const releaseStockMock = jest.fn().mockResolvedValue(undefined)
    const inventoryAdapter = {
      reserveStock: reserveStockMock,
      releaseStock: releaseStockMock
    } as unknown as IInventoryServiceAdapter

    const catalogAdapter = {
      getProductPrices: jest
        .fn()
        .mockResolvedValue(
          options?.prices ?? makePriceMap([['SKU-1', 'seller-1']])
        )
    } as unknown as ICatalogServiceAdapter

    const publishEventMock = jest.fn()
    const eventBus = { publish: publishEventMock } as unknown as EventBus

    const prisma = {
      buyer: {
        findFirst: jest.fn().mockResolvedValue(
          options && 'buyer' in options
            ? options.buyer
            : {
                id: 'buyer-uuid-1',
                userId: 'user-uuid-1',
                addresses: [{ id: 5, isDefault: true }]
              }
        )
      }
    } as unknown as PrismaService

    return {
      handler: new PlaceOrderHandler(
        cartRepository,
        orderRepository,
        inventoryAdapter,
        catalogAdapter,
        eventBus,
        prisma
      ),
      reserveStockMock,
      releaseStockMock,
      createOrderMock,
      saveCartMock,
      publishEventMock
    }
  }

  it('rejects missing cart with 404 HttpException', async () => {
    const { handler } = setup({ cart: null })

    await expect(
      handler.execute(new PlaceOrderCommand('clerk_1', 'missing-cart'))
    ).rejects.toThrow(HttpException)
  })

  it('rejects multi-seller cart before reserving stock', async () => {
    const { handler, reserveStockMock } = setup({
      cart: makeCart(['SKU-1', 'SKU-2']),
      prices: makePriceMap([
        ['SKU-1', 'seller-1'],
        ['SKU-2', 'seller-2']
      ])
    })

    await expect(
      handler.execute(new PlaceOrderCommand('clerk_1', 'cart-1'))
    ).rejects.toThrow(BadRequestException)
    expect(reserveStockMock).not.toHaveBeenCalled()
  })

  it('rejects when buyer has no owned delivery address before reserving stock', async () => {
    const { handler, reserveStockMock } = setup({
      buyer: { id: 'buyer-uuid-1', userId: 'user-uuid-1', addresses: [] }
    })

    await expect(
      handler.execute(new PlaceOrderCommand('clerk_1', 'cart-1'))
    ).rejects.toThrow(BadRequestException)
    expect(reserveStockMock).not.toHaveBeenCalled()
  })

  it('releases reserved stock when order persistence fails after reservation', async () => {
    const { handler, reserveStockMock, releaseStockMock } = setup({
      createOrderError: new Error('DB write failed')
    })

    await expect(
      handler.execute(
        new PlaceOrderCommand(
          'clerk_1',
          'cart-1',
          undefined,
          undefined,
          ShippingMethod.GHN,
          15000,
          'Fast delivery'
        )
      )
    ).rejects.toThrow('DB write failed')

    expect(reserveStockMock).toHaveBeenCalledTimes(1)
    expect(releaseStockMock).toHaveBeenCalledTimes(1)
  })

  it('persists order, checks out cart, and publishes OrderPlacedEvent on success', async () => {
    const { handler, createOrderMock, saveCartMock, publishEventMock } = setup()

    const result = await handler.execute(
      new PlaceOrderCommand('clerk_1', 'cart-1')
    )

    expect(result.getOrderNumber()).toMatch(/^ORD-/)
    expect(createOrderMock).toHaveBeenCalledTimes(1)
    expect(saveCartMock).toHaveBeenCalledTimes(1)
    expect(publishEventMock).toHaveBeenCalledTimes(1)
  })
})
