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

  function makePriceMap(skus = ['SKU-1'], shopId: number | null = 10) {
    const map = new Map()
    skus.forEach((sku, idx) => {
      map.set(sku, {
        productId: `${idx + 1}`,
        variantId: idx + 1,
        shopId,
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
    activeShop?: { id: number } | null
    existingIdempotentOrder?: { orderCode: string } | null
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
    const findByOrderNumberMock = jest.fn().mockResolvedValue({
      getId: () => '99',
      getOrderNumber: () => 'ORD-IDEMP-1'
    })
    const orderRepository = {
      create: createOrderMock,
      findByOrderNumber: findByOrderNumberMock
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
        .mockResolvedValue(options?.prices ?? makePriceMap(['SKU-1']))
    } as unknown as ICatalogServiceAdapter

    const publishEventMock = jest.fn()
    const eventBus = { publish: publishEventMock } as unknown as EventBus

    const prisma = {
      order: {
        findUnique: jest
          .fn()
          .mockResolvedValue(options?.existingIdempotentOrder ?? null)
      },
      shop: {
        findFirst: jest
          .fn()
          .mockResolvedValue(
            options && 'activeShop' in options ? options.activeShop : { id: 10 }
          )
      },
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

  it('returns existing order when idempotencyKey matches', async () => {
    const { handler, reserveStockMock, createOrderMock } = setup({
      existingIdempotentOrder: { orderCode: 'ORD-IDEMP-1' }
    })

    const result = await handler.execute(
      new PlaceOrderCommand('clerk_1', 'cart-1', 'idem-key-1')
    )

    expect(result.getOrderNumber()).toBe('ORD-IDEMP-1')
    expect(reserveStockMock).not.toHaveBeenCalled()
    expect(createOrderMock).not.toHaveBeenCalled()
  })

  it('rejects when no active single-shop record exists before reserving stock', async () => {
    const { handler, reserveStockMock } = setup({
      prices: makePriceMap(['SKU-1'], null),
      activeShop: null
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
