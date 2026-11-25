import { Body, Controller, Get, Post } from '@nestjs/common'

import { AddressService } from './address.service'
import { CreateAddressDto } from './application/dtos/create-address.dto'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

@Controller('addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  @Roles(Role.BUYER, Role.ADMIN)
  async listAddresses(@User() user: AuthenticatedUser) {
    return this.addressService.listAddresses(requireClerkId(user))
  }

  @Post('create')
  @Roles(Role.BUYER, Role.ADMIN)
  async createAddress(
    @Body() dto: CreateAddressDto,
    @User() user: AuthenticatedUser
  ) {
    return this.addressService.createAddress({
      userId: requireClerkId(user),
      address: dto.address,
      provinceId: dto.provinceId,
      districtId: dto.districtId,
      wardCode: dto.wardCode,
      isDefault: dto.isDefault
    })
  }
}
