import { Module } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { BrandController } from './brand.controller'
import { BrandService } from './brand.service'
import { ProductController } from './catalog.controller'
import { CatalogService } from './catalog.service'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'

import { CommonModule } from '~/common/common.module'

@Module({
  imports: [CommonModule],
  controllers: [ProductController, CategoryController, BrandController],
  providers: [PrismaService, CatalogService, CategoryService, BrandService]
})
export class CatalogModule {}
