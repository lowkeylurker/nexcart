import { Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { ShopStatus } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { UpdateStoreCommand } from './update-store.command'

@Injectable()
@CommandHandler(UpdateStoreCommand)
export class UpdateStoreHandler implements ICommandHandler<UpdateStoreCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: UpdateStoreCommand) {
    const existing = await this.prisma.shop.findFirst({
      where: { isDeleted: false },
      orderBy: { id: 'asc' },
      include: { address: true }
    })

    if (!existing) {
      return this.prisma.shop.create({
        data: {
          name: command.name,
          description: command.description,
          logoUrl: command.logoUrl,
          phone: command.phone,
          status: ShopStatus.ACTIVE,
          address: {
            create: {
              label: 'COMPANY',
              address: command.address,
              provinceId: command.provinceId,
              districtId: command.districtId,
              wardCode: command.wardCode,
              isDefault: true
            }
          }
        },
        include: { address: true }
      })
    }

    return this.prisma.shop.update({
      where: { id: existing.id },
      data: {
        name: command.name,
        description: command.description,
        logoUrl: command.logoUrl,
        phone: command.phone,
        address: existing.address
          ? {
              update: {
                address: command.address,
                provinceId: command.provinceId,
                districtId: command.districtId,
                wardCode: command.wardCode
              }
            }
          : {
              create: {
                label: 'COMPANY',
                address: command.address,
                provinceId: command.provinceId,
                districtId: command.districtId,
                wardCode: command.wardCode,
                isDefault: true
              }
            }
      },
      include: { address: true }
    })
  }
}
