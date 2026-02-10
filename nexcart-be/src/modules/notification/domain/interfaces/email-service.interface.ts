export interface IEmailService {
  send(
    userId: string,
    subject: string,
    message: string,
    data?: Record<string, unknown>
  ): Promise<void>
}

export const EMAIL_SERVICE_TOKEN = 'IEmailService'
