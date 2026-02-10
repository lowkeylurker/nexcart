import { Injectable, NotFoundException } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { GetCategoryQuery } from './get-category.query'
import { CategoryDto } from './list-categories.handler'

@Injectable()
@QueryHandler(GetCategoryQuery)
export class GetCategoryHandler
  implements IQueryHandler<GetCategoryQuery, CategoryDto>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetCategoryQuery): Promise<CategoryDto> {
    const category = await this.prisma.category.findFirst({
      where: {
        slug: query.slug,
        isDeleted: false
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
      }
    })

    if (!category) {
      throw new NotFoundException(`Category with slug ${query.slug} not found`)
    }

    return category
  }
}
