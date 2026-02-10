import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { RemoveFromCartCommand } from './remove-from-cart.command'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

@Injectable()
@CommandHandler(RemoveFromCartCommand)
export class RemoveFromCartHandler
  implements ICommandHandler<RemoveFromCartCommand>
{
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository
  ) {}

  async execute(command: RemoveFromCartCommand): Promise<void> {
    const cart = await this.cartRepository.findById(command.cartId)
    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    cart.removeItem(command.sku)

    await this.cartRepository.save(cart)
  }
}
