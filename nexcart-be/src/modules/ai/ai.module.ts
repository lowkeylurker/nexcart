import { Module } from '@nestjs/common'
import { PrismaModule } from 'prisma/prisma.module'

import { AiController } from './ai.controller'
import { AiChatService } from './application/services/ai-chat.service'
import { GeminiProvider } from './infrastructure/providers/gemini.provider'
import { PrismaVectorStore } from './infrastructure/repositories/prisma-vector.store'

@Module({
  imports: [PrismaModule],
  controllers: [AiController],
  providers: [GeminiProvider, PrismaVectorStore, AiChatService],
  exports: [GeminiProvider, PrismaVectorStore, AiChatService]
})
export class AiModule {}
