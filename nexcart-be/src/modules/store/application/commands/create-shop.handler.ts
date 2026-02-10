import { Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateShopCommand } from './create-shop.command'

@Injectable()
@CommandHandler(CreateShopCommand)
export class CreateShopHandler implements ICommandHandler<CreateShopCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateShopCommand) {
    const shop = await this.prisma.shop.create({
      data: {
        sellerId: command.sellerId,
        phone: command.phone,
        address: {
          create: {
            address: command.address,
            provinceId: command.provinceId,
            districtId: command.districtId,
            wardCode: command.wardCode
          }
        }
      },
      include: {
        address: true
      }
    })

    return shop
  }
}
