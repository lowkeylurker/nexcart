import { Body, Controller, Get, Put } from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { UpdateStoreCommand } from './application/commands/update-store.command'
import { UpdateStoreDto } from './application/dtos/update-store.dto'
import { GetStoreQuery } from './application/queries/get-store.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('store')
export class StoreController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Public()
  @Get()
  async getStore() {
    return this.queryBus.execute(new GetStoreQuery())
  }

  @Put()
  @Roles(Role.ADMIN)
  async updateStore(@Body() dto: UpdateStoreDto) {
    const command = new UpdateStoreCommand(
      dto.name,
      dto.description,
      dto.logoUrl,
      dto.phone,
      dto.address,
      dto.provinceId,
      dto.districtId,
      dto.wardCode
    )
    return this.commandBus.execute(command)
  }
}
