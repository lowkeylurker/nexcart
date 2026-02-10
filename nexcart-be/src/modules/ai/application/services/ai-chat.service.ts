import { Injectable, Logger } from '@nestjs/common'

import { GeminiProvider } from '../../infrastructure/providers/gemini.provider'
import {
  PrismaVectorStore,
  SimilarProduct
} from '../../infrastructure/repositories/prisma-vector.store'

export interface ChatResponse {
  text: string
  relatedProducts: SimilarProduct[]
}

/**
 * AI Chat Service - Implements RAG (Retrieval-Augmented Generation)
 * 1. Embeds user query
 * 2. Retrieves similar products from vector store
 * 3. Constructs prompt with context
 * 4. Generates response using Gemini
 */
@Injectable()
export class AiChatService {
  private readonly logger = new Logger(AiChatService.name)

  constructor(
    private readonly geminiProvider: GeminiProvider,
    private readonly vectorStore: PrismaVectorStore
  ) {}

  /**
   * Process user query and generate AI response with product context
   * @param message - User's question/query
   * @returns ChatResponse with AI text and related products
   */
  async processUserQuery(message: string): Promise<ChatResponse> {
    this.logger.log(`Processing user query: ${message.substring(0, 50)}...`)

    // Check if Gemini is initialized
    if (!this.geminiProvider.isInitialized()) {
      return {
        text: 'Xin lỗi, dịch vụ AI hiện không khả dụng. Vui lòng thử lại sau.',
        relatedProducts: []
      }
    }

    try {
      // Step 1: Embed the user query
      this.logger.debug('Embedding user query...')
      const queryVector = await this.geminiProvider.embedText(message)

      // Step 2: Retrieve similar products
      this.logger.debug('Searching for similar products...')
      const similarProducts = await this.vectorStore.searchSimilar(
        queryVector,
        5
      )

      // Step 3: Build prompt with context
      const prompt = this.buildPrompt(message, similarProducts)

      // Step 4: Generate response
      this.logger.debug('Generating AI response...')
      const response = await this.geminiProvider.generateCompletion(prompt)

      this.logger.log('Successfully generated AI response')

      return {
        text: response,
        relatedProducts: similarProducts
      }
    } catch (error) {
      this.logger.error(`Failed to process query: ${(error as Error).message}`)

      return {
        text: 'Xin lỗi, tôi không thể xử lý yêu cầu của bạn lúc này. Vui lòng thử lại sau.',
        relatedProducts: []
      }
    }
  }

  /**
   * Build the RAG prompt with product context
   */
  private buildPrompt(userQuery: string, products: SimilarProduct[]): string {
    const productContext =
      products.length > 0
        ? products
            .map(
              (p, i) =>
                `${i + 1}. **${p.name}** (Độ liên quan: ${(p.similarity * 100).toFixed(1)}%)\n   ${p.content}`
            )
            .join('\n\n')
        : 'Không tìm thấy sản phẩm nào phù hợp trong cửa hàng.'

    return `Bạn là NexCart AI Assistant - trợ lý mua sắm thông minh của cửa hàng NexCart.

**Ngữ cảnh - Sản phẩm trong cửa hàng:**
${productContext}

**Câu hỏi của khách hàng:** ${userQuery}

**Hướng dẫn trả lời:**
- Trả lời lịch sự, thân thiện bằng tiếng Việt.
- Nếu có sản phẩm phù hợp trong ngữ cảnh, hãy giới thiệu và đề xuất.
- Đề cập giá cả nếu có trong thông tin sản phẩm.
- Nếu không có sản phẩm phù hợp, hãy gợi ý các danh mục sản phẩm chung.
- Giữ câu trả lời ngắn gọn, súc tích (tối đa 3-4 câu).
- Không bịa đặt thông tin không có trong ngữ cảnh.

**Trả lời:**`
  }
}
