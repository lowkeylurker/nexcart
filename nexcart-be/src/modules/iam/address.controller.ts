import { Body, Controller, Post } from '@nestjs/common'
import { CommandBus } from '@nestjs/cqrs'

import { CreateAddressCommand } from './application/commands/create-address.command'
import { CreateAddressDto } from './application/dtos/create-address.dto'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

@Controller('addresses')
export class AddressController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('create')
  async createAddress(
    @Body() dto: CreateAddressDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new CreateAddressCommand(
      requireClerkId(user),
      dto.address,
      dto.provinceId,
      dto.districtId,
      dto.wardCode,
      dto.isDefault
    )
    return this.commandBus.execute(command)
  }
}
