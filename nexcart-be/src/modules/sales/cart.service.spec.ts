import { BadRequestException } from '@nestjs/common'
import { type Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CartService } from './cart.service'
import { Cart, CartStatus } from './domain/aggregates/cart.aggregate'
import { ICartRepository } from './domain/ports/i-cart.repository'

describe('CartService', () => {
  it('auto-initializes an empty active cart on getCart when user has none', async () => {
    const emptyCart = Cart.createForUser('clerk_1')
    const cartRepository = {
      findByUserId: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(emptyCart)
    } as unknown as ICartRepository

    const prisma = {
      productVariant: { findMany: jest.fn().mockResolvedValue([]) },
      inventoryItem: { findMany: jest.fn().mockResolvedValue([]) }
    } as unknown as PrismaService

    const service = new CartService(cartRepository, prisma)
    const dto = await service.getCart('clerk_1')

    expect(dto.userId).toBe('clerk_1')
    expect(dto.items).toEqual([])
  })

  it('hydrates cart items with product metadata and available stock', async () => {
    const cart = new Cart(
      '10',
      'clerk_1',
      null,
      CartStatus.ACTIVE,
      new Date(),
      new Date()
    )
    cart.addItem('1', 'YNX-4U', 2)

    const cartRepository = {
      findByUserId: jest.fn().mockResolvedValue(cart)
    } as unknown as ICartRepository

    const prisma = {
      productVariant: {
        findMany: jest.fn().mockResolvedValue([
          {
            sku: 'YNX-4U',
            name: '4U-G5',
            price: 2000000,
            discount: 10,
            imageUrl: 'v.jpg',
            product: {
              name: 'Astrox 100ZZ',
              slug: 'astrox-100zz',
              thumbnailUrl: 't.jpg'
            }
          }
        ])
      },
      inventoryItem: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ sku: 'YNX-4U', quantity: 5, reserved: 1 }])
      }
    } as unknown as PrismaService

    const service = new CartService(cartRepository, prisma)
    const dto = await service.getCart('clerk_1')

    expect(dto.items[0]).toMatchObject({
      sku: 'YNX-4U',
      quantity: 2,
      productName: 'Astrox 100ZZ',
      productSlug: 'astrox-100zz',
      variantName: '4U-G5',
      price: 2000000,
      discount: 10,
      effectivePrice: 1800000,
      stock: 4
    })
  })

  it('rejects addToCart when requested total quantity exceeds stock', async () => {
    const cart = new Cart(
      '10',
      'clerk_1',
      null,
      CartStatus.ACTIVE,
      new Date(),
      new Date()
    )
    cart.addItem('1', 'YNX-4U', 2)

    const cartRepository = {
      findByUserId: jest.fn().mockResolvedValue(cart)
    } as unknown as ICartRepository

    const prisma = {
      $transaction: jest.fn(
        (operation: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
          operation(prisma as unknown as Prisma.TransactionClient)
      ),
      inventoryItem: {
        findUnique: jest.fn().mockResolvedValue({ quantity: 4, reserved: 1 })
      }
    } as unknown as PrismaService

    const service = new CartService(cartRepository, prisma)

    await expect(
      service.addToCart({
        userId: 'clerk_1',
        productId: '1',
        sku: 'YNX-4U',
        quantity: 2
      })
    ).rejects.toThrow(BadRequestException)
  })
})
