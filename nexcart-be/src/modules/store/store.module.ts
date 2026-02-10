import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateShopHandler } from './application/commands/create-shop.handler'
import { GetPublicShopProfileHandler } from './application/queries/get-public-shop-profile.handler'
import { ListShopsHandler } from './application/queries/list-shops.handler'
import { StoreController } from './store.controller'

import { IamModule } from '~/modules/iam/iam.module'

const CommandHandlers = [CreateShopHandler]
const QueryHandlers = [ListShopsHandler, GetPublicShopProfileHandler]

@Module({
  imports: [CqrsModule, IamModule],
  controllers: [StoreController],
  providers: [PrismaService, ...CommandHandlers, ...QueryHandlers]
})
export class StoreModule {}
