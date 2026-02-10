import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'

import { CreateShopCommand } from './application/commands/create-shop.command'
import { CreateShopDto } from './application/dtos/create-shop.dto'
import { GetPublicShopProfileQuery } from './application/queries/get-public-shop-profile.query'
import { ListShopsQuery } from './application/queries/list-shops.query'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { RolesGuard } from '~/common/guards/roles.guard'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

interface JwtPayload {
  clerkId: string
  email: string
  role: string
}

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
  @Get('public/:sellerId')
  async getPublicShopProfile(@Param('sellerId') sellerId: string) {
    const query = new GetPublicShopProfileQuery(sellerId)
    return this.queryBus.execute(query)
  }

  @Get()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async listShops(@User() user: JwtPayload) {
    const query = new ListShopsQuery(user.clerkId)
    return this.queryBus.execute(query)
  }

  @Post('add')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async createShop(@Body() dto: CreateShopDto, @User() user: JwtPayload) {
    const command = new CreateShopCommand(
      user.clerkId,
      dto.phone,
      dto.address,
      dto.provinceId,
      dto.districtId,
      dto.wardCode
    )
    return this.commandBus.execute(command)
  }
}
