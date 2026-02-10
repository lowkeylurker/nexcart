import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'

import { GetCartQuery } from './get-cart.query'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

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

@Injectable()
@QueryHandler(GetCartQuery)
export class GetCartHandler implements IQueryHandler<GetCartQuery, CartDto> {
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository
  ) {}

  async execute(query: GetCartQuery): Promise<CartDto> {
    let cart: any = null

    if (query.cartId) {
      cart = await this.cartRepository.findById(query.cartId)
    } else if (query.userId) {
      cart = await this.cartRepository.findByUserId(query.userId)
    } else if (query.sessionId) {
      cart = await this.cartRepository.findBySessionId(query.sessionId)
    } else {
      throw new HttpException('No identifier provided', HttpStatus.BAD_REQUEST)
    }

    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    return {
      id: cart.id,
      userId: cart.userId,
      sessionId: cart.sessionId,
      status: cart.status,
      items: cart.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        sku: item.sku,
        quantity: item.quantity,
        addedAt: item.addedAt
      })),
      createdAt: cart.getCreatedAt(),
      updatedAt: cart.getUpdatedAt()
    }
  }
}
