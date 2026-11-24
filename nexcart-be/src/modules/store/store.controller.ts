import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { CreateShopCommand } from './application/commands/create-shop.command'
import { CreateShopDto } from './application/dtos/create-shop.dto'
import { GetPublicShopProfileQuery } from './application/queries/get-public-shop-profile.query'
import { ListShopsQuery } from './application/queries/list-shops.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireSellerId } from '~/common/utils/auth-context.util'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('shops')
export class StoreController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  /**
   * Get public shop profile by seller ID
   * This endpoint is public and does not require authentication
   */
  @Public()
  @Get('public/:sellerId')
  async getPublicShopProfile(@Param('sellerId') sellerId: string) {
    const query = new GetPublicShopProfileQuery(sellerId)
    return this.queryBus.execute(query)
  }

  @Get()
  @Roles(Role.SELLER, Role.ADMIN)
  async listShops(@User() user: AuthenticatedUser) {
    const query = new ListShopsQuery(requireSellerId(user))
    return this.queryBus.execute(query)
  }

  @Post('add')
  @Roles(Role.SELLER, Role.ADMIN)
  async createShop(
    @Body() dto: CreateShopDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new CreateShopCommand(
      requireSellerId(user),
      dto.phone,
      dto.address,
      dto.provinceId,
      dto.districtId,
      dto.wardCode
    )
    return this.commandBus.execute(command)
  }
}
