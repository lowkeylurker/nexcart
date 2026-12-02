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
import { Type } from 'class-transformer'
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min
} from 'class-validator'

import { BrandService } from './brand.service'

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

class ListBrandsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  categoryId?: number
}

@Controller('brands')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Public()
  @Get()
  async listBrands(@Query() query: ListBrandsQuery) {
    return this.brandService.listBrands(query.categoryId)
  }

  @Post()
  @Roles(Role.ADMIN)
  async createBrand(@Body() dto: UpsertBrandDto) {
    return this.brandService.createBrand(dto)
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateBrand(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertBrandDto
  ) {
    return this.brandService.updateBrand(id, dto)
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteBrand(@Param('id', ParseIntPipe) id: number) {
    return this.brandService.deleteBrand(id)
  }
}
