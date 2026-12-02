import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { type Prisma } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'
import { serializableTransaction } from 'prisma/serializable-transaction'

import { Cart } from './domain/aggregates/cart.aggregate'
import { ICartRepository } from './domain/ports/i-cart.repository'

export interface CartItemDto {
  id: string
  productId: string
  sku: string
  quantity: number
  addedAt: Date
  productName: string
  productSlug: string
  variantName: string
  imageUrl: string | null
  price: number
  discount: number
  effectivePrice: number
  stock: number
}

export interface CartDto {
  id: string
  userId: string | null
  sessionId: string | null
  status: string
  items: CartItemDto[]
  createdAt: Date
  updatedAt: Date
}

export interface AddToCartInput {
  userId?: string
  sessionId?: string
  productId: string
  sku: string
  quantity: number
}

/**
 * Coordinates buyer shopping cart queries and mutations.
 */
@Injectable()
export class CartService {
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository,
    private readonly prisma: PrismaService
  ) {}

  async getCart(
    userId?: string,
    sessionId?: string,
    cartId?: string
  ): Promise<CartDto> {
    let cart: Cart | null = null

    if (cartId) {
      cart = await this.cartRepository.findById(cartId)
    } else if (userId) {
      cart = await this.cartRepository.findByUserId(userId)
      if (!cart) {
        cart = await this.cartRepository.create(Cart.createForUser(userId))
      }
    } else if (sessionId) {
      cart = await this.cartRepository.findBySessionId(sessionId)
    } else {
      throw new HttpException('No identifier provided', HttpStatus.BAD_REQUEST)
    }

    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    return this.toHydratedCartDto(cart)
  }

  async addToCart(input: AddToCartInput): Promise<CartDto> {
    const savedCart = await serializableTransaction(
      this.prisma,
      async (tx) => {
        let cart: Cart | null = null

        if (input.userId) {
          cart = await this.cartRepository.findByUserId(input.userId, tx)
        } else if (input.sessionId) {
          cart = await this.cartRepository.findBySessionId(input.sessionId)
        } else {
          throw new HttpException(
            'Either userId or sessionId must be provided',
            HttpStatus.BAD_REQUEST
          )
        }

        if (!cart) {
          cart = input.userId
            ? Cart.createForUser(input.userId)
            : Cart.createForGuest(input.sessionId!)
          cart = await this.cartRepository.create(cart, tx)
        }

        const existingQty =
          cart
            .getItems()
            .find((item) => item.getSku() === input.sku)
            ?.getQuantity() ?? 0
        await this.assertStockAvailable(
          input.sku,
          existingQty + input.quantity,
          tx
        )

        cart.addItem(input.productId, input.sku, input.quantity)
        return this.cartRepository.save(cart, tx)
      },
      true
    )
    return this.toHydratedCartDto(savedCart)
  }

  async updateCartItem(
    cartId: string,
    sku: string,
    quantity: number,
    userId?: string
  ): Promise<void> {
    await serializableTransaction(this.prisma, async (tx) => {
      const cart = await this.loadOwnedCart(cartId, userId, tx)

      if (quantity > 0) {
        await this.assertStockAvailable(sku, quantity, tx)
      }

      try {
        cart.updateItemQuantity(sku, quantity)
      } catch (error) {
        throw new NotFoundException(
          error instanceof Error ? error.message : 'Cart item not found'
        )
      }

      await this.cartRepository.save(cart, tx)
    })
  }

  async removeFromCart(
    cartId: string,
    sku: string,
    userId?: string
  ): Promise<void> {
    await serializableTransaction(this.prisma, async (tx) => {
      const cart = await this.loadOwnedCart(cartId, userId, tx)
      cart.removeItem(sku)
      await this.cartRepository.save(cart, tx)
    })
  }

  private async assertStockAvailable(
    sku: string,
    requestedQty: number,
    tx: Prisma.TransactionClient
  ): Promise<void> {
    if (!tx.inventoryItem?.findUnique) {
      return
    }

    const inventory = await tx.inventoryItem.findUnique({
      where: { sku },
      select: { quantity: true, reserved: true }
    })

    if (!inventory) {
      return
    }

    const available = Math.max(0, inventory.quantity - inventory.reserved)
    if (requestedQty > available) {
      throw new BadRequestException(
        `Insufficient stock for SKU ${sku} (available: ${available})`
      )
    }
  }

  private async toHydratedCartDto(cart: Cart): Promise<CartDto> {
    const items = cart.getItems()
    const skus = Array.from(new Set(items.map((item) => item.getSku())))

    const variantMap = new Map<
      string,
      {
        productName: string
        productSlug: string
        variantName: string
        imageUrl: string | null
        price: number
        discount: number
      }
    >()
    const stockMap = new Map<string, number>()

    if (skus.length > 0 && this.prisma?.productVariant?.findMany) {
      const variants = await this.prisma.productVariant.findMany({
        where: { sku: { in: skus } },
        select: {
          sku: true,
          name: true,
          price: true,
          discount: true,
          imageUrl: true,
          product: {
            select: { name: true, slug: true, thumbnailUrl: true }
          }
        }
      })

      for (const v of variants) {
        variantMap.set(v.sku, {
          productName: v.product.name,
          productSlug: v.product.slug,
          variantName: v.name,
          imageUrl: v.imageUrl || v.product.thumbnailUrl || null,
          price: v.price,
          discount: v.discount
        })
      }

      if (this.prisma.inventoryItem?.findMany) {
        const inventoryRows = await this.prisma.inventoryItem.findMany({
          where: { sku: { in: skus } },
          select: { sku: true, quantity: true, reserved: true }
        })
        for (const row of inventoryRows) {
          stockMap.set(row.sku, Math.max(0, row.quantity - row.reserved))
        }
      }
    }

    return {
      id: cart.getId(),
      userId: cart.getUserId(),
      sessionId: cart.getSessionId(),
      status: cart.getStatus(),
      items: items.map((item) => {
        const meta = variantMap.get(item.getSku())
        const price = meta?.price ?? 0
        const discount = meta?.discount ?? 0
        const effectivePrice = Math.max(
          0,
          Math.round(price * (1 - discount / 100))
        )
        return {
          id: item.getId(),
          productId: item.getProductId(),
          sku: item.getSku(),
          quantity: item.getQuantity(),
          addedAt: item.getAddedAt(),
          productName: meta?.productName ?? item.getSku(),
          productSlug: meta?.productSlug ?? '',
          variantName: meta?.variantName ?? '',
          imageUrl: meta?.imageUrl ?? null,
          price,
          discount,
          effectivePrice,
          stock: stockMap.get(item.getSku()) ?? 0
        }
      }),
      createdAt: cart.getCreatedAt(),
      updatedAt: cart.getUpdatedAt()
    }
  }

  private async loadOwnedCart(
    cartId: string,
    userId: string | undefined,
    tx: Prisma.TransactionClient
  ): Promise<Cart> {
    const cart = await this.cartRepository.findById(cartId, tx)
    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    if (userId && cart.getUserId() !== userId) {
      throw new ForbiddenException('You do not own this cart')
    }

    return cart
  }
}
