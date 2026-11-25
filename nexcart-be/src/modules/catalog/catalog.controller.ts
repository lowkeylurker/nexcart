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

import { CreateProductRequestDto } from './application/dtos/create-product.request.dto'
import { UpdateProductRequestDto } from './application/dtos/update-product.request.dto'
import { CatalogService } from './catalog.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('catalog/products')
export class ProductController {
  constructor(private readonly catalogService: CatalogService) {}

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
    return this.catalogService.listProducts({
      categoryId: categoryId ? parseInt(categoryId, 10) : undefined,
      brandId: brandId ? parseInt(brandId, 10) : undefined,
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search
    })
  }

  @Public()
  @Get(':slug')
  async getProductDetails(@Param('slug') slug: string) {
    return this.catalogService.getProductDetails(undefined, slug)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createProduct(@Body() dto: CreateProductRequestDto) {
    return this.catalogService.createProduct({
      name: dto.name,
      slug: dto.slug,
      description: dto.description,
      price: dto.price,
      images: dto.images,
      categoryId: dto.categoryId,
      brandId: dto.brandId,
      thumbnailUrl: dto.thumbnailUrl,
      sku: dto.sku,
      variants: dto.variants.map((variant) => ({
        ...variant,
        attributes: variant.attributes ?? {}
      }))
    })
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductRequestDto
  ) {
    return this.catalogService.updateProduct(id, dto)
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.deleteProduct(id)
  }

  @Post(':id/publish')
  @Roles(Role.ADMIN)
  async publishProduct(
    @Param('id', ParseIntPipe) id: number,
    @User() user: AuthenticatedUser
  ) {
    return this.catalogService.publishProduct(id, user.role)
  }
}
