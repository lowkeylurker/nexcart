import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { CartMapper } from './cart.mapper'
import { Cart } from '../../domain/aggregates/cart.aggregate'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

@Injectable()
export class PrismaCartRepository implements ICartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Cart | null> {
    // Cart uses numeric id, but domain uses string
    const cartId = parseInt(id, 10)
    if (isNaN(cartId)) return null

    const cart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        cartItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      }
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  async findByUserId(userId: string): Promise<Cart | null> {
    // Find buyer by clerkId first
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) return null

    const cart = await this.prisma.cart.findUnique({
      where: { buyerId: buyer.id },
      include: {
        cartItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      }
    })

    if (!cart) {
      return null
    }

    return CartMapper.toDomain(cart)
  }

  async findBySessionId(_sessionId: string): Promise<Cart | null> {
    // Original Cart model doesn't support session-based carts
    // Guest carts are not supported in this schema
    return null
  }

  async save(cart: Cart): Promise<Cart> {
    const { cartId, items } = CartMapper.toPersistence(cart)

    await this.prisma.cart.update({
      where: { id: cartId },
      data: {
        cartItems: {
          deleteMany: {},
          create: items.map((item) => ({
            productVariantId: item.productVariantId,
            quantity: item.quantity
          }))
        }
      }
    })

    return this.findById(cartId.toString()) as Promise<Cart>
  }

  async create(cart: Cart): Promise<Cart> {
    const userId = cart.getUserId()
    if (!userId) {
      throw new Error('Cannot create cart without userId')
    }

    // Find or create buyer
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) {
      throw new Error('Buyer not found for user')
    }

    const { items } = CartMapper.toPersistence(cart)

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
      include: {
        cartItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      }
    })

    return CartMapper.toDomain(created)
  }
}
