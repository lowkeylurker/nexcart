import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { CreateProductCommand } from './application/commands/create-product.command'
import { PublishProductCommand } from './application/commands/publish-product.command'
import { CreateProductRequestDto } from './application/dtos/create-product.request.dto'
import { GetProductDetailsQuery } from './application/queries/get-product-details.query'
import { ListProductsQuery } from './application/queries/list-products.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireSellerId } from '~/common/utils/auth-context.util'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('catalog/products')
export class ProductController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Public()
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

  @Public()
  @Get(':slug')
  async getProductDetails(@Param('slug') slug: string) {
    const query = new GetProductDetailsQuery(undefined, slug)
    return this.queryBus.execute(query)
  }

  @Post()
  @Roles(Role.SELLER, Role.ADMIN)
  async createProduct(
    @Body() dto: CreateProductRequestDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new CreateProductCommand(
      dto.name,
      dto.slug,
      dto.description,
      dto.price,
      dto.images,
      dto.categoryId,
      dto.brandId,
      requireSellerId(user),
      dto.thumbnailUrl,
      dto.sku,
      dto.variants.map((variant) => ({
        ...variant,
        attributes: variant.attributes ?? {}
      }))
    )

    return this.commandBus.execute(command)
  }

  @Post(':id/publish')
  @Roles(Role.SELLER, Role.ADMIN)
  async publishProduct(
    @Param('id', ParseIntPipe) id: number,
    @User() user: AuthenticatedUser
  ) {
    const command = new PublishProductCommand(
      id,
      user.sellerId ?? null,
      user.role
    )
    return this.commandBus.execute(command)
  }
}
