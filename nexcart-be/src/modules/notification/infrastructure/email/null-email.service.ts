import { Injectable } from '@nestjs/common'

import { IEmailService } from '../../domain/interfaces/email-service.interface'

@Injectable()
export class NullEmailService implements IEmailService {
  async send(
    userId: string,
    subject: string,
    message: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    // Email delivery is optional for now
  }
}
