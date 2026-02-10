import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { AddToCartCommand } from './add-to-cart.command'
import { Cart } from '../../domain/aggregates/cart.aggregate'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

@Injectable()
@CommandHandler(AddToCartCommand)
export class AddToCartHandler
  implements ICommandHandler<AddToCartCommand, Cart>
{
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository
  ) {}

  async execute(command: AddToCartCommand): Promise<Cart> {
    let cart: Cart | null = null

    if (command.userId) {
      cart = await this.cartRepository.findByUserId(command.userId)
    } else if (command.sessionId) {
      cart = await this.cartRepository.findBySessionId(command.sessionId)
    } else {
      throw new HttpException(
        'Either userId or sessionId must be provided',
        HttpStatus.BAD_REQUEST
      )
    }

    if (!cart) {
      if (command.userId) {
        cart = Cart.createForUser(command.userId)
      } else {
        cart = Cart.createForGuest(command.sessionId!)
      }
      cart = await this.cartRepository.create(cart)
    }

    cart.addItem(command.productId, command.sku, command.quantity)

    return this.cartRepository.save(cart)
  }
}
