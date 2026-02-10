import { Injectable, BadRequestException } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateAddressCommand } from './create-address.command'

@Injectable()
@CommandHandler(CreateAddressCommand)
export class CreateAddressHandler
  implements ICommandHandler<CreateAddressCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateAddressCommand) {
    // Get buyer by clerkId
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: command.userId }
      },
      include: { addresses: true }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found')
    }

    // If this is the first address or isDefault is true, set as default
    const shouldBeDefault = buyer.addresses.length === 0 || command.isDefault

    // If setting as default, unset other defaults
    if (shouldBeDefault && buyer.addresses.length > 0) {
      await this.prisma.address.updateMany({
        where: { buyerId: buyer.id },
        data: { isDefault: false }
      })
    }

    // Create the address
    const address = await this.prisma.address.create({
      data: {
        buyerId: buyer.id,
        address: command.address,
        provinceId: command.provinceId,
        districtId: command.districtId,
        wardCode: command.wardCode,
        isDefault: shouldBeDefault
      }
    })

    // Return all addresses for the buyer
    const addresses = await this.prisma.address.findMany({
      where: { buyerId: buyer.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    })

    return addresses
  }
}
