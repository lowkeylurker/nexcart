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
import { CatalogService, ProductSortOption } from './catalog.service'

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
    @Query('categories') categories?: string,
    @Query('brandId') brandId?: string,
    @Query('brands') brands?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('q') q?: string | Record<string, string>,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('rating') rating?: string,
    @Query('sort') sort?: ProductSortOption,
    @Query('includeSpecifications') includeSpecifications?: string,
    @Query('inStock') inStock?: string
  ) {
    const legacyQ = typeof q === 'object' && q !== null ? q : {}
    const parseIntOpt = (val?: string): number | undefined => {
      if (!val) return undefined
      const parsed = parseInt(val, 10)
      return Number.isNaN(parsed) ? undefined : parsed
    }
    const parseIdList = (val?: string): number[] | undefined => {
      if (!val) return undefined
      const ids = val
        .split(',')
        .map((item) => parseInt(item.trim(), 10))
        .filter((num) => !Number.isNaN(num) && num > 0)
      return ids.length > 0 ? ids : undefined
    }

    const resolvedSearch =
      search || (typeof q === 'string' ? q : legacyQ.name || undefined)

    return this.catalogService.listProducts({
      categoryId: parseIntOpt(
        categoryId || legacyQ.categoryId || legacyQ.category_id
      ),
      categoryIds: parseIdList(categories),
      brandId: parseIntOpt(brandId || legacyQ.brandId || legacyQ.brand_id),
      brandIds: parseIdList(brands),
      status,
      page: parseIntOpt(page) ?? 1,
      limit: parseIntOpt(limit) ?? 20,
      search: resolvedSearch,
      minPrice: parseIntOpt(minPrice || legacyQ.minPrice),
      maxPrice: parseIntOpt(maxPrice || legacyQ.maxPrice),
      rating: parseIntOpt(rating || legacyQ.rating),
      sort,
      includeSpecifications: includeSpecifications === 'true',
      inStock: inStock === 'true'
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
