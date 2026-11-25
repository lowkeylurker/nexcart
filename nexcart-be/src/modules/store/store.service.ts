import { Injectable } from '@nestjs/common'
import { ShopStatus } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

export interface StoreProfileDto {
  id: number
  name: string
  description: string | null
  logoUrl: string | null
  phone: string
  status: ShopStatus
  address: {
    id: number
    address: string
    provinceId: number
    districtId: number
    wardCode: string
  } | null
  stats: {
    productCount: number
  }
}

export interface UpdateStoreInput {
  name: string
  description?: string
  logoUrl?: string
  phone: string
  address: string
  provinceId: number
  districtId: number
  wardCode: string
}

/**
 * Manages the singleton store profile and warehouse address configuration.
 */
@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  async getStore(): Promise<StoreProfileDto> {
    let shop = await this.prisma.shop.findFirst({
      where: { isDeleted: false },
      orderBy: { id: 'asc' },
      include: { address: true }
    })

    if (!shop) {
      shop = await this.prisma.shop.create({
        data: {
          name: 'NexCart Badminton Official',
          description: 'Cửa hàng dụng cụ cầu lông chính hãng.',
          phone: '1900 6868',
          status: ShopStatus.ACTIVE
        },
        include: { address: true }
      })
    }

    const productCount = await this.prisma.product.count({
      where: { isDeleted: false }
    })

    return {
      id: shop.id,
      name: shop.name,
      description: shop.description,
      logoUrl: shop.logoUrl,
      phone: shop.phone,
      status: shop.status,
      address: shop.address
        ? {
            id: shop.address.id,
            address: shop.address.address,
            provinceId: shop.address.provinceId,
            districtId: shop.address.districtId,
            wardCode: shop.address.wardCode
          }
        : null,
      stats: { productCount }
    }
  }

  async updateStore(input: UpdateStoreInput) {
    const existing = await this.prisma.shop.findFirst({
      where: { isDeleted: false },
      orderBy: { id: 'asc' },
      include: { address: true }
    })

    if (!existing) {
      return this.prisma.shop.create({
        data: {
          name: input.name,
          description: input.description,
          logoUrl: input.logoUrl,
          phone: input.phone,
          status: ShopStatus.ACTIVE,
          address: {
            create: {
              label: 'COMPANY',
              address: input.address,
              provinceId: input.provinceId,
              districtId: input.districtId,
              wardCode: input.wardCode,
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
        name: input.name,
        description: input.description,
        logoUrl: input.logoUrl,
        phone: input.phone,
        address: existing.address
          ? {
              update: {
                address: input.address,
                provinceId: input.provinceId,
                districtId: input.districtId,
                wardCode: input.wardCode
              }
            }
          : {
              create: {
                label: 'COMPANY',
                address: input.address,
                provinceId: input.provinceId,
                districtId: input.districtId,
                wardCode: input.wardCode,
                isDefault: true
              }
            }
      },
      include: { address: true }
    })
  }
}
