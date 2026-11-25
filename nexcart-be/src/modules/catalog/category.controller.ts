import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query
} from '@nestjs/common'
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString
} from 'class-validator'

import { CategoryService } from './category.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

class UpsertCategoryDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsString()
  @IsNotEmpty()
  slug: string

  @IsString()
  @IsOptional()
  description?: string

  @IsString()
  @IsOptional()
  thumbnailUrl?: string

  @IsInt()
  @IsOptional()
  parentId?: number | null

  @IsBoolean()
  @IsOptional()
  isLeaf?: boolean
}

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Public()
  @Get()
  async listCategories(@Query('parentId') parentId?: string) {
    return this.categoryService.listCategories(
      parentId ? parseInt(parentId, 10) : undefined
    )
  }

  @Public()
  @Get(':slug')
  async getCategory(@Param('slug') slug: string) {
    return this.categoryService.getCategoryBySlug(slug)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createCategory(@Body() dto: UpsertCategoryDto) {
    return this.categoryService.createCategory(dto)
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertCategoryDto
  ) {
    return this.categoryService.updateCategory(id, dto)
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteCategory(@Param('id', ParseIntPipe) id: number) {
    return this.categoryService.deleteCategory(id)
  }
}
