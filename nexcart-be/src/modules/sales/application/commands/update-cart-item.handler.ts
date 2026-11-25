import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { UpdateCartItemCommand } from './update-cart-item.command'
import { ICartRepository } from '../../domain/ports/i-cart.repository'

@Injectable()
@CommandHandler(UpdateCartItemCommand)
export class UpdateCartItemHandler
  implements ICommandHandler<UpdateCartItemCommand>
{
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository
  ) {}

  async execute(command: UpdateCartItemCommand): Promise<void> {
    const cart = await this.cartRepository.findById(command.cartId)
    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    if (command.userId && cart.getUserId() !== command.userId) {
      throw new ForbiddenException('You do not own this cart')
    }

    try {
      cart.updateItemQuantity(command.sku, command.quantity)
    } catch (error) {
      throw new NotFoundException(
        error instanceof Error ? error.message : 'Cart item not found'
      )
    }

    await this.cartRepository.save(cart)
  }
}
