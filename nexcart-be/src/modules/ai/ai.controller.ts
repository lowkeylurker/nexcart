import { Body, Controller, Get, Post } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'

import { ChatMessageDto } from './application/dtos/chat-message.dto'
import { AiChatService } from './application/services/ai-chat.service'
import { GeminiProvider } from './infrastructure/providers/gemini.provider'
import { PrismaVectorStore } from './infrastructure/repositories/prisma-vector.store'

import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Public()
@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(
    private readonly chatService: AiChatService,
    private readonly vectorStore: PrismaVectorStore,
    private readonly geminiProvider: GeminiProvider
  ) {}

  /**
   * POST /ai/chat
   * Process user chat message and return AI response with related products
   */
  @Post('chat')
  @ApiOperation({ summary: 'Chat with AI assistant about products' })
  async chat(@Body() dto: ChatMessageDto) {
    const result = await this.chatService.processUserQuery(dto.message)

    return {
      text: result.text,
      relatedProducts: result.relatedProducts.map((p) => ({
        id: p.id,
        name: p.name,
        similarity: p.similarity,
        thumbnailUrl: p.thumbnailUrl,
        slug: p.slug
      }))
    }
  }

  /**
   * GET /ai/status
   * Check AI service status
   */
  @Get('status')
  @ApiOperation({ summary: 'Check AI service status' })
  async getStatus() {
    const embeddingCount = await this.vectorStore.getEmbeddingCount()
    const isGeminiReady = this.geminiProvider.isInitialized()

    return {
      status: isGeminiReady ? 'ready' : 'unavailable',
      geminiInitialized: isGeminiReady,
      embeddedProducts: embeddingCount,
      message: isGeminiReady
        ? `AI service ready with ${embeddingCount} indexed products`
        : 'Gemini API key not configured'
    }
  }
}
