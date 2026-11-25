import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface CreateAddressInput {
  userId: string
  address: string
  provinceId: number
  districtId: number
  wardCode: string
  isDefault?: boolean
}

export interface UpdateAddressInput {
  userId: string
  id: number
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
        isDefault: Boolean(shouldBeDefault)
      }
    })

    return this.listAddresses(input.userId)
  }

  async updateAddress(input: UpdateAddressInput) {
    const { buyer, existing } = await this.loadOwnedAddress(
      input.userId,
      input.id
    )

    if (input.isDefault) {
      await this.prisma.address.updateMany({
        where: { buyerId: buyer.id, id: { not: existing.id } },
        data: { isDefault: false }
      })
    }

    await this.prisma.address.update({
      where: { id: existing.id },
      data: {
        address: input.address,
        provinceId: input.provinceId,
        districtId: input.districtId,
        wardCode: input.wardCode,
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {})
      }
    })

    return this.listAddresses(input.userId)
  }

  async setDefaultAddress(userId: string, id: number) {
    const { buyer, existing } = await this.loadOwnedAddress(userId, id)

    await this.prisma.$transaction([
      this.prisma.address.updateMany({
        where: { buyerId: buyer.id },
        data: { isDefault: false }
      }),
      this.prisma.address.update({
        where: { id: existing.id },
        data: { isDefault: true }
      })
    ])

    return this.listAddresses(userId)
  }

  async deleteAddress(userId: string, id: number) {
    const { buyer, existing } = await this.loadOwnedAddress(userId, id)

    const linkedOrderCount = await this.prisma.order.count({
      where: { buyerAddressId: existing.id }
    })
    if (linkedOrderCount > 0) {
      throw new BadRequestException(
        'Cannot delete address linked to existing orders'
      )
    }

    await this.prisma.address.delete({ where: { id: existing.id } })

    if (existing.isDefault) {
      const nextAddress = await this.prisma.address.findFirst({
        where: { buyerId: buyer.id },
        orderBy: { createdAt: 'desc' }
      })
      if (nextAddress) {
        await this.prisma.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true }
        })
      }
    }

    return this.listAddresses(userId)
  }

  private async loadOwnedAddress(userId: string, id: number) {
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } },
      select: { id: true }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer not found')
    }

    const existing = await this.prisma.address.findUnique({
      where: { id }
    })

    if (!existing) {
      throw new NotFoundException('Address not found')
    }

    if (existing.buyerId !== buyer.id) {
      throw new ForbiddenException('You do not own this address')
    }

    return { buyer, existing }
  }
}
