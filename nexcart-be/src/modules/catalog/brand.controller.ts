import { Controller, Get } from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'

import { ListBrandsQuery } from './application/queries/list-brands.query'

@Controller('brands')
export class BrandController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async listBrands() {
    const query = new ListBrandsQuery()
    return this.queryBus.execute(query)
  }
}
