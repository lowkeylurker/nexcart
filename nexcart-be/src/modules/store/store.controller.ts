import { Body, Controller, Get, Put } from '@nestjs/common'

import { UpdateStoreDto } from './application/dtos/update-store.dto'
import { StoreService } from './store.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('store')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  @Public()
  @Get()
  async getStore() {
    return this.storeService.getStore()
  }

  @Put()
  @Roles(Role.ADMIN)
  async updateStore(@Body() dto: UpdateStoreDto) {
    return this.storeService.updateStore(dto)
  }
}
