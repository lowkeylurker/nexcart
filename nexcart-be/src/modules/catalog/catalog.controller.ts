import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { CreateProductCommand } from './application/commands/create-product.command'
import { PublishProductCommand } from './application/commands/publish-product.command'
import { CreateProductRequestDto } from './application/dtos/create-product.request.dto'
import { GetProductDetailsQuery } from './application/queries/get-product-details.query'
import { ListProductsQuery } from './application/queries/list-products.query'

import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { RolesGuard } from '~/common/guards/roles.guard'
import { Role } from '~/common/constants/roles.enum'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

interface JwtPayload {
  sub: string
  email: string
  role: string
  sellerId?: string
}

@Controller('catalog/products')
export class ProductController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Get()
  async listProducts(
    @Query('categoryId') categoryId?: string,
    @Query('brandId') brandId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const query = new ListProductsQuery(
      categoryId ? parseInt(categoryId) : undefined,
      brandId ? parseInt(brandId) : undefined,
      status,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20
    )

    return this.queryBus.execute(query)
  }

  @Get(':slug')
  async getProductDetails(@Param('slug') slug: string) {
    const query = new GetProductDetailsQuery(undefined, slug)
    return this.queryBus.execute(query)
  }

  @Post()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async createProduct(
    @Body() dto: CreateProductRequestDto,
    @User() user: JwtPayload
  ) {
    const command = new CreateProductCommand(
      dto.name,
      dto.slug,
      dto.description,
      dto.price,
      dto.images,
      dto.categoryId,
      dto.brandId,
      user.sellerId || user.sub,
      dto.thumbnailUrl,
      dto.sku,
      dto.variants
    )

    return this.commandBus.execute(command)
  }

  @Post(':id/publish')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async publishProduct(@Param('id') id: string) {
    const command = new PublishProductCommand(parseInt(id))
    return this.commandBus.execute(command)
  }
}
