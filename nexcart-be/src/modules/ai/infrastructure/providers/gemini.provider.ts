import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai'
import { Injectable, Logger, OnModuleInit } from '@nestjs/common'

/**
 * GeminiProvider - Handles all interactions with Google Gemini AI
 * Uses text-embedding-004 for embeddings (768 dimensions)
 * Uses gemini-1.5-flash for chat completions
 */
@Injectable()
export class GeminiProvider implements OnModuleInit {
  private readonly logger = new Logger(GeminiProvider.name)
  private genAI: GoogleGenerativeAI
  private embeddingModel: GenerativeModel
  private chatModel: GenerativeModel

  onModuleInit() {
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY not found. AI features will not work.')
      return
    }

    this.genAI = new GoogleGenerativeAI(apiKey)

    // Initialize embedding model (768 dimensions)
    this.embeddingModel = this.genAI.getGenerativeModel({
      model: 'text-embedding-004'
    })

    // Initialize chat model
    this.chatModel = this.genAI.getGenerativeModel({
      model: 'gemini-1.5-flash'
    })

    this.logger.log('Gemini AI provider initialized successfully')
  }

  /**
   * Generate embedding vector for given text
   * @param text - The text to embed
   * @returns Promise<number[]> - 768-dimensional vector
   */
  async embedText(text: string): Promise<number[]> {
    if (!this.embeddingModel) {
      throw new Error('Gemini embedding model not initialized')
    }

    try {
      const result = await this.embeddingModel.embedContent(text)
      const embedding = result.embedding

      return embedding.values
    } catch (error) {
      this.logger.error(`Failed to embed text: ${(error as Error).message}`)
      throw error
    }
  }

  /**
   * Generate completion/response from Gemini
   * @param prompt - The prompt to send to the model
   * @returns Promise<string> - Generated response text
   */
  async generateCompletion(prompt: string): Promise<string> {
    if (!this.chatModel) {
      throw new Error('Gemini chat model not initialized')
    }

    try {
      const result = await this.chatModel.generateContent(prompt)
      const response = result.response

      return response.text()
    } catch (error) {
      this.logger.error(
        `Failed to generate completion: ${(error as Error).message}`
      )
      throw error
    }
  }

  /**
   * Check if the provider is properly initialized
   */
  isInitialized(): boolean {
    return !!this.genAI && !!this.embeddingModel && !!this.chatModel
  }
}
