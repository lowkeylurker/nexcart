import { Body, Controller, Post, UseGuards } from '@nestjs/common'
import { CommandBus } from '@nestjs/cqrs'

import { CreateAddressCommand } from './application/commands/create-address.command'
import { CreateAddressDto } from './application/dtos/create-address.dto'
import { ClerkAuthGuard } from './infrastructure/guards/clerk-auth.guard'

import { User } from '~/common/decorators/user.decorator'

interface JwtPayload {
  clerkId: string
  email: string
  role: string
}

@Controller('addresses')
export class AddressController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('create')
  @UseGuards(ClerkAuthGuard)
  async createAddress(@Body() dto: CreateAddressDto, @User() user: JwtPayload) {
    const command = new CreateAddressCommand(
      user.clerkId,
      dto.address,
      dto.provinceId,
      dto.districtId,
      dto.wardCode,
      dto.isDefault
    )
    return this.commandBus.execute(command)
  }
}
