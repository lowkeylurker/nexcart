import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { Role } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { PublishProductCommand } from './publish-product.command'

@Injectable()
@CommandHandler(PublishProductCommand)
export class PublishProductHandler
  implements ICommandHandler<PublishProductCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: PublishProductCommand) {
    if (command.role !== Role.ADMIN) {
      throw new ForbiddenException('Only ADMIN can publish products')
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id: command.productId,
        isDeleted: false
      },
      include: {
        productVariants: true
      }
    })

    if (!product) {
      throw new NotFoundException('Product not found')
    }

    if (product.productVariants.length === 0) {
      throw new BadRequestException(
        'Cannot publish product without at least one variant'
      )
    }

    return {
      ...product,
      published: true
    }
  }
}
