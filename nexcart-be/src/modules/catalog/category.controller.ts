import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query
} from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator'
import { PrismaService } from 'prisma/prisma.service'

import { GetCategoryQuery } from './application/queries/get-category.query'
import { ListCategoriesQuery } from './application/queries/list-categories.query'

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
  constructor(
    private readonly queryBus: QueryBus,
    private readonly prisma: PrismaService
  ) {}

  @Public()
  @Get()
  async listCategories(@Query('parentId') parentId?: string) {
    const query = new ListCategoriesQuery(
      parentId ? parseInt(parentId, 10) : undefined
    )
    return this.queryBus.execute(query)
  }

  @Public()
  @Get(':slug')
  async getCategory(@Param('slug') slug: string) {
    const query = new GetCategoryQuery(slug)
    return this.queryBus.execute(query)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createCategory(@Body() dto: UpsertCategoryDto) {
    const existing = await this.prisma.category.findFirst({
      where: { slug: dto.slug }
    })
    if (existing) {
      throw new HttpException(
        'Category slug already exists',
        HttpStatus.CONFLICT
      )
    }

    return this.prisma.category.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        thumbnailUrl: dto.thumbnailUrl,
        parentId: dto.parentId ?? null,
        isLeaf: dto.isLeaf ?? true
      }
    })
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertCategoryDto
  ) {
    const existing = await this.prisma.category.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Category not found')
    }

    if (dto.slug !== existing.slug) {
      const conflict = await this.prisma.category.findFirst({
        where: { slug: dto.slug, id: { not: id } }
      })
      if (conflict) {
        throw new HttpException(
          'Category slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        thumbnailUrl: dto.thumbnailUrl,
        parentId: dto.parentId ?? null,
        isLeaf: dto.isLeaf ?? existing.isLeaf
      }
    })
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteCategory(@Param('id', ParseIntPipe) id: number) {
    const existing = await this.prisma.category.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Category not found')
    }

    await this.prisma.category.update({
      where: { id },
      data: { isDeleted: true }
    })
    return { message: 'Category deleted successfully' }
  }
}
