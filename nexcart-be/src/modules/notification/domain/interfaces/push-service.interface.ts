export interface IPushService {
  send(userId: string, payload: unknown): Promise<void>
}

export const PUSH_SERVICE_TOKEN = 'IPushService'
