import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException
} from '@nestjs/common'

import { Cart } from './domain/aggregates/cart.aggregate'
import { ICartRepository } from './domain/ports/i-cart.repository'

export interface CartItemDto {
  id: string
  productId: string
  sku: string
  quantity: number
  addedAt: Date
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
    private readonly cartRepository: ICartRepository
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
    } else if (sessionId) {
      cart = await this.cartRepository.findBySessionId(sessionId)
    } else {
      throw new HttpException('No identifier provided', HttpStatus.BAD_REQUEST)
    }

    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    return {
      id: cart.getId(),
      userId: cart.getUserId(),
      sessionId: cart.getSessionId(),
      status: cart.getStatus(),
      items: cart.getItems().map((item) => ({
        id: item.getId(),
        productId: item.getProductId(),
        sku: item.getSku(),
        quantity: item.getQuantity(),
        addedAt: item.getAddedAt()
      })),
      createdAt: cart.getCreatedAt(),
      updatedAt: cart.getUpdatedAt()
    }
  }

  async addToCart(input: AddToCartInput): Promise<Cart> {
    let cart: Cart | null = null

    if (input.userId) {
      cart = await this.cartRepository.findByUserId(input.userId)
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
      cart = await this.cartRepository.create(cart)
    }

    cart.addItem(input.productId, input.sku, input.quantity)
    return this.cartRepository.save(cart)
  }

  async updateCartItem(
    cartId: string,
    sku: string,
    quantity: number,
    userId?: string
  ): Promise<void> {
    const cart = await this.loadOwnedCart(cartId, userId)

    try {
      cart.updateItemQuantity(sku, quantity)
    } catch (error) {
      throw new NotFoundException(
        error instanceof Error ? error.message : 'Cart item not found'
      )
    }

    await this.cartRepository.save(cart)
  }

  async removeFromCart(
    cartId: string,
    sku: string,
    userId?: string
  ): Promise<void> {
    const cart = await this.loadOwnedCart(cartId, userId)
    cart.removeItem(sku)
    await this.cartRepository.save(cart)
  }

  private async loadOwnedCart(cartId: string, userId?: string): Promise<Cart> {
    const cart = await this.cartRepository.findById(cartId)
    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    if (userId && cart.getUserId() !== userId) {
      throw new ForbiddenException('You do not own this cart')
    }

    return cart
  }
}
