import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListCategoriesQuery } from './list-categories.query'

export interface CategoryDto {
  id: number
  name: string
  slug: string
  description: string | null
  thumbnailUrl: string | null
  isLeaf: boolean
  parentId: number | null
  children?: CategoryDto[]
}

@Injectable()
@QueryHandler(ListCategoriesQuery)
export class ListCategoriesHandler
  implements IQueryHandler<ListCategoriesQuery, CategoryDto[]>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListCategoriesQuery): Promise<CategoryDto[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        isDeleted: false,
        parentId: query.parentId ?? null
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        thumbnailUrl: true,
        isLeaf: true,
        parentId: true,
        children: {
          where: { isDeleted: false },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            thumbnailUrl: true,
            isLeaf: true,
            parentId: true
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    return categories
  }
}
