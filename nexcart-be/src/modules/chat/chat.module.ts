import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from 'prisma/prisma.module'

import { ChatController } from './chat.controller'
import { ChatDomainService } from './domain/services/chat-domain.service'
import { ChatGateway } from './infrastructure/gateways/chat.gateway'

import { IamModule } from '~/modules/iam/iam.module'

@Module({
  imports: [ConfigModule, PrismaModule, IamModule],
  controllers: [ChatController],
  providers: [ChatDomainService, ChatGateway],
  exports: [ChatDomainService, ChatGateway]
})
export class ChatModule {}
