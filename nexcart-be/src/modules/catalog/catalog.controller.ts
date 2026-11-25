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
import { CommandBus, QueryBus } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateProductCommand } from './application/commands/create-product.command'
import { PublishProductCommand } from './application/commands/publish-product.command'
import { CreateProductRequestDto } from './application/dtos/create-product.request.dto'
import { UpdateProductRequestDto } from './application/dtos/update-product.request.dto'
import { GetProductDetailsQuery } from './application/queries/get-product-details.query'
import { ListProductsQuery } from './application/queries/list-products.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('catalog/products')
export class ProductController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly prisma: PrismaService
  ) {}

  @Public()
  @Get()
  async listProducts(
    @Query('categoryId') categoryId?: string,
    @Query('brandId') brandId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string
  ) {
    const query = new ListProductsQuery(
      categoryId ? parseInt(categoryId, 10) : undefined,
      brandId ? parseInt(brandId, 10) : undefined,
      status,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
      search
    )

    return this.queryBus.execute(query)
  }

  @Public()
  @Get(':slug')
  async getProductDetails(@Param('slug') slug: string) {
    const query = new GetProductDetailsQuery(undefined, slug)
    return this.queryBus.execute(query)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createProduct(@Body() dto: CreateProductRequestDto) {
    const command = new CreateProductCommand(
      dto.name,
      dto.slug,
      dto.description,
      dto.price,
      dto.images,
      dto.categoryId,
      dto.brandId,
      dto.thumbnailUrl,
      dto.sku,
      dto.variants.map((variant) => ({
        ...variant,
        attributes: variant.attributes ?? {}
      }))
    )

    return this.commandBus.execute(command)
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductRequestDto
  ) {
    const existing = await this.prisma.product.findFirst({
      where: { id, isDeleted: false },
      include: { productVariants: { orderBy: { id: 'asc' }, take: 1 } }
    })
    if (!existing) {
      throw new NotFoundException('Product not found')
    }

    if (dto.slug && dto.slug !== existing.slug) {
      const slugConflict = await this.prisma.product.findFirst({
        where: { slug: dto.slug, id: { not: id } },
        select: { id: true }
      })
      if (slugConflict) {
        throw new HttpException(
          'Product with this slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.thumbnailUrl !== undefined
          ? { thumbnailUrl: dto.thumbnailUrl }
          : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.brandId !== undefined ? { brandId: dto.brandId } : {})
      },
      include: { productVariants: true }
    })

    if (
      updated.productVariants[0] &&
      (dto.defaultVariantPrice !== undefined ||
        dto.defaultVariantDiscount !== undefined)
    ) {
      await this.prisma.productVariant.update({
        where: { id: updated.productVariants[0].id },
        data: {
          ...(dto.defaultVariantPrice !== undefined
            ? { price: dto.defaultVariantPrice }
            : {}),
          ...(dto.defaultVariantDiscount !== undefined
            ? { discount: dto.defaultVariantDiscount }
            : {})
        }
      })
    }

    return updated
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteProduct(@Param('id', ParseIntPipe) id: number) {
    const existing = await this.prisma.product.findFirst({
      where: { id, isDeleted: false },
      select: { id: true }
    })
    if (!existing) {
      throw new NotFoundException('Product not found')
    }

    await this.prisma.product.update({
      where: { id },
      data: { isDeleted: true }
    })

    return { message: 'Product deleted successfully' }
  }

  @Post(':id/publish')
  @Roles(Role.ADMIN)
  async publishProduct(
    @Param('id', ParseIntPipe) id: number,
    @User() user: AuthenticatedUser
  ) {
    const command = new PublishProductCommand(id, user.role)
    return this.commandBus.execute(command)
  }
}
