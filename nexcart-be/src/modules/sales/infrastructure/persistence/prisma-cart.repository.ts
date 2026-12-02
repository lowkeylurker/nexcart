import { BadRequestException, Injectable } from '@nestjs/common'
import { type Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CartMapper } from './cart.mapper'
import { Cart } from '../../domain/aggregates/cart.aggregate'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

const CART_INCLUDE = {
  buyer: {
    select: {
      user: {
        select: {
          clerkId: true
        }
      }
    }
  },
  cartItems: {
    include: {
      productVariant: {
        include: { product: true }
      }
    }
  }
} as const

@Injectable()
export class PrismaCartRepository implements ICartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(
    id: string,
    db: Prisma.TransactionClient = this.prisma
  ): Promise<Cart | null> {
    const cartId = parseInt(id, 10)
    if (isNaN(cartId)) return null

    const cart = await db.cart.findUnique({
      where: { id: cartId },
      include: CART_INCLUDE
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  async findByUserId(
    userId: string,
    db: Prisma.TransactionClient = this.prisma
  ): Promise<Cart | null> {
    const buyer = await db.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) return null

    const cart = await db.cart.findUnique({
      where: { buyerId: buyer.id },
      include: CART_INCLUDE
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  findBySessionId(_sessionId: string): Promise<Cart | null> {
    return Promise.resolve(null)
  }

  async save(cart: Cart, tx?: Prisma.TransactionClient): Promise<Cart> {
    if (!tx) {
      return this.prisma.$transaction((db) => this.save(cart, db))
    }
    const variantMap = await this.resolveVariantIdsBySku(cart, tx)
    const { cartId, items } = CartMapper.toPersistence(cart, variantMap)

    const currentItems = await tx.cartItem.findMany({
      where: { cartId },
      select: { id: true, productVariantId: true, quantity: true }
    })
    const currentByVariant = new Map(
      currentItems.map((item) => [item.productVariantId, item])
    )
    const nextVariantIds = new Set(items.map((item) => item.productVariantId))
    const removed = currentItems.filter(
      (item) => !nextVariantIds.has(item.productVariantId)
    )
    if (removed.length > 0) {
      await tx.cartItem.deleteMany({
        where: { id: { in: removed.map((item) => item.id) } }
      })
    }
    for (const item of items) {
      const current = currentByVariant.get(item.productVariantId)
      if (!current) {
        await tx.cartItem.create({
          data: {
            cartId,
            productVariantId: item.productVariantId,
            quantity: item.quantity
          }
        })
      } else if (current.quantity !== item.quantity) {
        await tx.cartItem.update({
          where: { id: current.id },
          data: { quantity: item.quantity }
        })
      }
    }

    return this.findById(cartId.toString(), tx) as Promise<Cart>
  }

  async create(
    cart: Cart,
    db: Prisma.TransactionClient = this.prisma
  ): Promise<Cart> {
    const userId = cart.getUserId()
    if (!userId) {
      throw new BadRequestException('Cannot create cart without userId')
    }

    const buyer = await db.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found for user')
    }

    const variantMap = await this.resolveVariantIdsBySku(cart, db)
    const { items } = CartMapper.toPersistence(cart, variantMap)

    const created = await db.cart.upsert({
      where: { buyerId: buyer.id },
      update: {},
      create: {
        buyerId: buyer.id,
        cartItems: {
          create: items.map((item) => ({
            productVariantId: item.productVariantId,
            quantity: item.quantity
          }))
        }
      },
      include: CART_INCLUDE
    })

    return CartMapper.toDomain(created)
  }

  private async resolveVariantIdsBySku(
    cart: Cart,
    db: Prisma.TransactionClient
  ): Promise<Map<string, number>> {
    const skus = Array.from(new Set(cart.getItems().map((i) => i.getSku())))
    const variantMap = new Map<string, number>()
    if (skus.length === 0) {
      return variantMap
    }

    const variants = await db.productVariant.findMany({
      where: { sku: { in: skus } },
      select: { id: true, sku: true }
    })

    for (const variant of variants) {
      variantMap.set(variant.sku, variant.id)
    }

    return variantMap
  }
}
