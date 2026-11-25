import { BadRequestException, HttpException } from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { ShippingMethod } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { Cart, CartStatus } from './domain/aggregates/cart.aggregate'
import { Order } from './domain/aggregates/order.aggregate'
import { ICartRepository } from './domain/ports/i-cart.repository'
import { ICatalogServiceAdapter } from './domain/ports/i-catalog-service.adapter'
import { IInventoryServiceAdapter } from './domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from './domain/ports/i-order.repository'
import { OrderService } from './order.service'

describe('OrderService', () => {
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
      service: new OrderService(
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
    const { service } = setup({ cart: null })

    await expect(
      service.placeOrder({ userId: 'clerk_1', cartId: 'missing-cart' })
    ).rejects.toThrow(HttpException)
  })

  it('returns existing order when idempotencyKey matches', async () => {
    const { service, reserveStockMock, createOrderMock } = setup({
      existingIdempotentOrder: { orderCode: 'ORD-IDEMP-1' }
    })

    const result = await service.placeOrder({
      userId: 'clerk_1',
      cartId: 'cart-1',
      idempotencyKey: 'idem-key-1'
    })

    expect(result.orderNumber).toBe('ORD-IDEMP-1')
    expect(reserveStockMock).not.toHaveBeenCalled()
    expect(createOrderMock).not.toHaveBeenCalled()
  })

  it('rejects when no active single-shop record exists before reserving stock', async () => {
    const { service, reserveStockMock } = setup({
      prices: makePriceMap(['SKU-1'], null),
      activeShop: null
    })

    await expect(
      service.placeOrder({ userId: 'clerk_1', cartId: 'cart-1' })
    ).rejects.toThrow(BadRequestException)
    expect(reserveStockMock).not.toHaveBeenCalled()
  })

  it('rejects when buyer has no owned delivery address before reserving stock', async () => {
    const { service, reserveStockMock } = setup({
      buyer: { id: 'buyer-uuid-1', userId: 'user-uuid-1', addresses: [] }
    })

    await expect(
      service.placeOrder({ userId: 'clerk_1', cartId: 'cart-1' })
    ).rejects.toThrow(BadRequestException)
    expect(reserveStockMock).not.toHaveBeenCalled()
  })

  it('releases reserved stock when order persistence fails after reservation', async () => {
    const { service, reserveStockMock, releaseStockMock } = setup({
      createOrderError: new Error('DB write failed')
    })

    await expect(
      service.placeOrder({
        userId: 'clerk_1',
        cartId: 'cart-1',
        shippingMethod: ShippingMethod.GHN,
        shippingFee: 15000,
        note: 'Fast delivery'
      })
    ).rejects.toThrow('DB write failed')

    expect(reserveStockMock).toHaveBeenCalledTimes(1)
    expect(releaseStockMock).toHaveBeenCalledTimes(1)
  })

  it('persists order, checks out cart, and publishes OrderPlacedEvent on success', async () => {
    const { service, createOrderMock, saveCartMock, publishEventMock } = setup()

    const result = await service.placeOrder({
      userId: 'clerk_1',
      cartId: 'cart-1'
    })

    expect(result.orderNumber).toMatch(/^ORD-/)
    expect(result.orderCode).toBe(result.orderNumber)
    expect(result.shippingFee).toBe(30000)
    expect(result.finalPrice).toBe(130000)
    expect(createOrderMock).toHaveBeenCalledTimes(1)
    expect(saveCartMock).toHaveBeenCalledTimes(1)
    expect(publishEventMock).toHaveBeenCalledTimes(1)
  })

  it('supports partial cart checkout (selectedSkus) while preserving unselected items', async () => {
    const cart = makeCart(['SKU-1', 'SKU-2'])
    const { service, saveCartMock } = setup({
      cart,
      prices: makePriceMap(['SKU-1', 'SKU-2'])
    })

    const result = await service.placeOrder({
      userId: 'clerk_1',
      cartId: 'cart-1',
      selectedSkus: ['SKU-1']
    })

    expect(result.items).toHaveLength(1)
    expect(result.items[0].sku).toBe('SKU-1')
    expect(saveCartMock).toHaveBeenCalledTimes(1)
    expect(cart.getItems().map((i) => i.getSku())).toEqual(['SKU-2'])
    expect(cart.getStatus()).toBe(CartStatus.ACTIVE)
  })

  it('supports direct buy-now checkout (directItems) without touching active cart', async () => {
    const { service, saveCartMock, reserveStockMock } = setup({
      prices: makePriceMap(['SKU-DIRECT'])
    })

    const result = await service.placeOrder({
      userId: 'clerk_1',
      directItems: [{ sku: 'SKU-DIRECT', quantity: 2 }],
      shippingMethod: ShippingMethod.GHTK
    })

    expect(result.items).toHaveLength(1)
    expect(result.items[0].sku).toBe('SKU-DIRECT')
    expect(result.items[0].quantity).toBe(2)
    expect(result.shippingFee).toBe(25000)
    expect(reserveStockMock).toHaveBeenCalledWith([
      expect.objectContaining({ sku: 'SKU-DIRECT', amount: 2 })
    ])
    expect(saveCartMock).not.toHaveBeenCalled()
  })
})
