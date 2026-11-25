import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { UpdateStoreHandler } from './application/commands/update-store.handler'
import { GetStoreHandler } from './application/queries/get-store.handler'
import { StoreController } from './store.controller'

import { IamModule } from '~/modules/iam/iam.module'

const CommandHandlers = [UpdateStoreHandler]
const QueryHandlers = [GetStoreHandler]

@Module({
  imports: [CqrsModule, IamModule],
  controllers: [StoreController],
  providers: [PrismaService, ...CommandHandlers, ...QueryHandlers]
})
export class StoreModule {}
