import { BadRequestException, Injectable } from '@nestjs/common'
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

  async findById(id: string): Promise<Cart | null> {
    const cartId = parseInt(id, 10)
    if (isNaN(cartId)) return null

    const cart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: CART_INCLUDE
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  async findByUserId(userId: string): Promise<Cart | null> {
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) return null

    const cart = await this.prisma.cart.findUnique({
      where: { buyerId: buyer.id },
      include: CART_INCLUDE
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  async findBySessionId(_sessionId: string): Promise<Cart | null> {
    return null
  }

  async save(cart: Cart): Promise<Cart> {
    const variantMap = await this.resolveVariantIdsBySku(cart)
    const { cartId, items } = CartMapper.toPersistence(cart, variantMap)

    await this.prisma.$transaction(async (tx) => {
      await tx.cartItem.deleteMany({ where: { cartId } })
      if (items.length > 0) {
        await tx.cartItem.createMany({
          data: items.map((item) => ({
            cartId,
            productVariantId: item.productVariantId,
            quantity: item.quantity
          }))
        })
      }
    })

    return this.findById(cartId.toString()) as Promise<Cart>
  }

  async create(cart: Cart): Promise<Cart> {
    const userId = cart.getUserId()
    if (!userId) {
      throw new BadRequestException('Cannot create cart without userId')
    }

    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found for user')
    }

    const variantMap = await this.resolveVariantIdsBySku(cart)
    const { items } = CartMapper.toPersistence(cart, variantMap)

    const created = await this.prisma.cart.create({
      data: {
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
    cart: Cart
  ): Promise<Map<string, number>> {
    const skus = Array.from(new Set(cart.getItems().map((i) => i.getSku())))
    const variantMap = new Map<string, number>()
    if (skus.length === 0) {
      return variantMap
    }

    const variants = await this.prisma.productVariant.findMany({
      where: { sku: { in: skus } },
      select: { id: true, sku: true }
    })

    for (const variant of variants) {
      variantMap.set(variant.sku, variant.id)
    }

    return variantMap
  }
}
