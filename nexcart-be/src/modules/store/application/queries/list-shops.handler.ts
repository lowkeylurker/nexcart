import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListShopsQuery } from './list-shops.query'

export interface ShopDto {
  id: number
  phone: string
  status: string
  createdAt: Date
  address: {
    id: number
    address: string
    provinceId: number
    districtId: number
    wardCode: string
  } | null
}

@Injectable()
@QueryHandler(ListShopsQuery)
export class ListShopsHandler
  implements IQueryHandler<ListShopsQuery, ShopDto[]>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListShopsQuery): Promise<ShopDto[]> {
    const shops = await this.prisma.shop.findMany({
      where: {
        sellerId: query.sellerId,
        isDeleted: false
      },
      select: {
        id: true,
        phone: true,
        status: true,
        createdAt: true,
        address: {
          select: {
            id: true,
            address: true,
            provinceId: true,
            districtId: true,
            wardCode: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return shops
  }
}
