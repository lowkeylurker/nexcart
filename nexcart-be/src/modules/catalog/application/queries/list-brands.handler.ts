import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListBrandsQuery } from './list-brands.query'

export interface BrandDto {
  id: number
  name: string
  slug: string
}

@Injectable()
@QueryHandler(ListBrandsQuery)
export class ListBrandsHandler
  implements IQueryHandler<ListBrandsQuery, BrandDto[]>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(_query: ListBrandsQuery): Promise<BrandDto[]> {
    const brands = await this.prisma.brand.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        name: true,
        slug: true
      },
      orderBy: { name: 'asc' }
    })

    return brands
  }
}
