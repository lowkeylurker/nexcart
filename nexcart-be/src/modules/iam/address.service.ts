import { BadRequestException, Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface CreateAddressInput {
  userId: string
  address: string
  provinceId: number
  districtId: number
  wardCode: string
  isDefault?: boolean
}

/**
 * Manages buyer delivery addresses and default address selection.
 */
@Injectable()
export class AddressService {
  constructor(private readonly prisma: PrismaService) {}

  async listAddresses(userId: string) {
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: userId }
      },
      select: { id: true }
    })

    if (!buyer) {
      return []
    }

    return this.prisma.address.findMany({
      where: { buyerId: buyer.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    })
  }

  async createAddress(input: CreateAddressInput) {
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: input.userId }
      },
      include: { addresses: true }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found')
    }

    const shouldBeDefault = buyer.addresses.length === 0 || input.isDefault

    if (shouldBeDefault && buyer.addresses.length > 0) {
      await this.prisma.address.updateMany({
        where: { buyerId: buyer.id },
        data: { isDefault: false }
      })
    }

    await this.prisma.address.create({
      data: {
        buyerId: buyer.id,
        address: input.address,
        provinceId: input.provinceId,
        districtId: input.districtId,
        wardCode: input.wardCode,
        isDefault: shouldBeDefault
      }
    })

    return this.prisma.address.findMany({
      where: { buyerId: buyer.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    })
  }
}
