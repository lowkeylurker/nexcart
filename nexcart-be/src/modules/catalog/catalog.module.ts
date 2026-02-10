import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { AddVariantHandler } from './application/commands/add-variant.handler'
import { CreateProductHandler } from './application/commands/create-product.handler'
import { PublishProductHandler } from './application/commands/publish-product.handler'
import { GetCategoryHandler } from './application/queries/get-category.handler'
import { GetProductDetailsHandler } from './application/queries/get-product-details.handler'
import { ListBrandsHandler } from './application/queries/list-brands.handler'
import { ListCategoriesHandler } from './application/queries/list-categories.handler'
import { ListProductsHandler } from './application/queries/list-products.handler'
import { BrandController } from './brand.controller'
import { ProductController } from './catalog.controller'
import { CategoryController } from './category.controller'
import { PrismaBrandRepository } from './infrastructure/persistence/prisma-brand.repository'
import { PrismaCategoryRepository } from './infrastructure/persistence/prisma-category.repository'
import { PrismaProductRepository } from './infrastructure/persistence/prisma-product.repository'

import { CommonModule } from '~/common/common.module'

const CommandHandlers = [
  CreateProductHandler,
  AddVariantHandler,
  PublishProductHandler
]

const QueryHandlers = [
  ListProductsHandler,
  GetProductDetailsHandler,
  ListCategoriesHandler,
  GetCategoryHandler,
  ListBrandsHandler
]

const Repositories = [
  {
    provide: 'IProductRepository',
    useClass: PrismaProductRepository
  },
  {
    provide: 'ICategoryRepository',
    useClass: PrismaCategoryRepository
  },
  {
    provide: 'IBrandRepository',
    useClass: PrismaBrandRepository
  }
]

@Module({
  imports: [CommonModule, CqrsModule],
  controllers: [ProductController, CategoryController, BrandController],
  providers: [
    PrismaService,
    ...CommandHandlers,
    ...QueryHandlers,
    ...Repositories
  ],
  exports: ['IProductRepository', 'ICategoryRepository', 'IBrandRepository']
})
export class CatalogModule {}
