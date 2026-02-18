import http from '@/lib/http'

export interface AiChatResponse {
  text: string
  relatedProducts: {
    id: number
    name: string
    similarity: number
    thumbnailUrl?: string
    slug?: string
  }[]
}

export interface AiStatusResponse {
  status: 'ready' | 'unavailable'
  geminiInitialized: boolean
  embeddedProducts: number
  message: string
}

/**
 * Send chat message to AI assistant
 */
export async function sendAiChatMessage(
  message: string
): Promise<AiChatResponse> {
  const response = await http.post<AiChatResponse>('/ai/chat', { message })
  return response.data
}

/**
 * Get AI service status
 */
export async function getAiStatus(): Promise<AiStatusResponse> {
  const response = await http.get<AiStatusResponse>('/ai/status')
  return response.data
}
