import { Module } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { StoreController } from './store.controller'
import { StoreService } from './store.service'

import { IamModule } from '~/modules/iam/iam.module'

@Module({
  imports: [IamModule],
  controllers: [StoreController],
  providers: [PrismaService, StoreService]
})
export class StoreModule {}
