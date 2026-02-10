import { Injectable } from '@nestjs/common'
import { Address as PrismaAddress } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { IBuyerAddressRepository } from '../ports/buyer-address-repository.port'

import { BuyerAddress } from '~/modules/iam/user-domain/aggregates/buyer-address.aggregate'
import { Address } from '~/modules/shared/domain/value-objects/address.value-object'

@Injectable()
export class BuyerAddressRepository implements IBuyerAddressRepository {
  constructor(private prisma: PrismaService) {}

  async save(address: BuyerAddress): Promise<BuyerAddress> {
    const existingId = address.getId()
    const addressVo = address.getAddress()

    const persisted = await this.prisma.address.upsert({
      where: { id: existingId || 0 },
      update: {
        address: addressVo.street,
        isDefault: address.isDefaultAddress()
      },
      create: {
        buyerId: address.getBuyerId(),
        address: addressVo.street,
        districtId: 0, // Default values for required fields
        provinceId: 0,
        wardCode: addressVo.postalCode,
        isDefault: address.isDefaultAddress()
      }
    })

    return this.mapToDomain(persisted)
  }

  async findById(id: number): Promise<BuyerAddress | null> {
    const persisted = await this.prisma.address.findUnique({
      where: { id }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findDefaultByBuyerId(buyerId: string): Promise<BuyerAddress | null> {
    const persisted = await this.prisma.address.findFirst({
      where: {
        buyerId,
        isDefault: true
      }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findAllByBuyerId(buyerId: string): Promise<BuyerAddress[]> {
    const addresses = await this.prisma.address.findMany({
      where: { buyerId }
    })

    return addresses.map((addr) => this.mapToDomain(addr))
  }

  async updateIsDefault(id: number, isDefault: boolean): Promise<void> {
    await this.prisma.address.update({
      where: { id },
      data: { isDefault }
    })
  }

  async delete(id: number): Promise<void> {
    await this.prisma.address.delete({
      where: { id }
    })
  }

  private mapToDomain(raw: PrismaAddress): BuyerAddress {
    const addressVo = Address.create(
      raw.address, // street
      raw.wardCode, // city (using wardCode as city)
      raw.wardCode // postalCode
    )

    return new BuyerAddress(
      raw.id,
      raw.buyerId ?? '',
      addressVo,
      raw.isDefault,
      raw.createdAt,
      raw.updatedAt
    )
  }
}
