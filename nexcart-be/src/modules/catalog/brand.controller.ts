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
  Put
} from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'
import { IsNotEmpty, IsString } from 'class-validator'
import { PrismaService } from 'prisma/prisma.service'

import { ListBrandsQuery } from './application/queries/list-brands.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

class UpsertBrandDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsString()
  @IsNotEmpty()
  slug: string
}

@Controller('brands')
export class BrandController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly prisma: PrismaService
  ) {}

  @Public()
  @Get()
  async listBrands() {
    const query = new ListBrandsQuery()
    return this.queryBus.execute(query)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createBrand(@Body() dto: UpsertBrandDto) {
    const existing = await this.prisma.brand.findFirst({
      where: { slug: dto.slug }
    })
    if (existing) {
      throw new HttpException('Brand slug already exists', HttpStatus.CONFLICT)
    }

    return this.prisma.brand.create({
      data: { name: dto.name, slug: dto.slug }
    })
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateBrand(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertBrandDto
  ) {
    const existing = await this.prisma.brand.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Brand not found')
    }

    if (dto.slug !== existing.slug) {
      const conflict = await this.prisma.brand.findFirst({
        where: { slug: dto.slug, id: { not: id } }
      })
      if (conflict) {
        throw new HttpException(
          'Brand slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    return this.prisma.brand.update({
      where: { id },
      data: { name: dto.name, slug: dto.slug }
    })
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteBrand(@Param('id', ParseIntPipe) id: number) {
    const existing = await this.prisma.brand.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Brand not found')
    }

    await this.prisma.brand.update({
      where: { id },
      data: { isDeleted: true }
    })
    return { message: 'Brand deleted successfully' }
  }
}
