import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { ShopStatus } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { GetStoreQuery } from './get-store.query'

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

@Injectable()
@QueryHandler(GetStoreQuery)
export class GetStoreHandler
  implements IQueryHandler<GetStoreQuery, StoreProfileDto>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(_query: GetStoreQuery): Promise<StoreProfileDto> {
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
}
