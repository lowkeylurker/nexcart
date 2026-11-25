import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put
} from '@nestjs/common'
import { IsNotEmpty, IsString } from 'class-validator'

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

@Controller('brands')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Public()
  @Get()
  async listBrands() {
    return this.brandService.listBrands()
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
