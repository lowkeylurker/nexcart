import { Controller, Get, Param, Query } from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'

import { GetCategoryQuery } from './application/queries/get-category.query'
import { ListCategoriesQuery } from './application/queries/list-categories.query'

import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Public()
@Controller('categories')
export class CategoryController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async listCategories(@Query('parentId') parentId?: string) {
    const query = new ListCategoriesQuery(
      parentId ? parseInt(parentId) : undefined
    )
    return this.queryBus.execute(query)
  }

  @Get(':slug')
  async getCategory(@Param('slug') slug: string) {
    const query = new GetCategoryQuery(slug)
    return this.queryBus.execute(query)
  }
}
