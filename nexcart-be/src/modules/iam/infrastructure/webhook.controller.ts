import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Logger,
  Post
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Webhook } from 'svix'

import { UserSyncService } from '../user-sync.service'
import { Public } from './decorators/public.decorator'

interface ClerkWebhookEvent {
  type: string
  data: {
    id: string
    email_addresses?: Array<{ email_address: string }>
    first_name?: string
    last_name?: string
    image_url?: string
    public_metadata?: { role?: string }
  }
}

@Controller('webhooks/clerk')
export class ClerkWebhookController {
  private readonly logger = new Logger(ClerkWebhookController.name)
  private webhookSecret: string

  constructor(
    private readonly userSyncService: UserSyncService,
    private readonly configService: ConfigService
  ) {
    this.webhookSecret =
      this.configService.get<string>('CLERK_WEBHOOK_SECRET') ?? ''
  }

  @Public()
  @Post()
  async handleWebhook(
    @Headers('svix-id') svixId: string,
    @Headers('svix-timestamp') svixTimestamp: string,
    @Headers('svix-signature') svixSignature: string,
    @Body() payload: unknown
  ) {
    if (!svixId || !svixTimestamp || !svixSignature) {
      throw new BadRequestException('Missing svix headers')
    }

    const wh = new Webhook(this.webhookSecret)
    let event: ClerkWebhookEvent

    try {
      event = wh.verify(JSON.stringify(payload), {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature
      }) as ClerkWebhookEvent
    } catch (_err) {
      throw new BadRequestException('Invalid webhook signature')
    }

    switch (event.type) {
      case 'user.created':
      case 'user.updated':
        await this.handleUserSync(event)
        break
      case 'user.deleted':
        this.handleUserDeleted(event)
        break
      default:
        this.logger.warn(`Unhandled webhook event type: ${event.type}`)
    }

    return { success: true }
  }

  private async handleUserSync(event: ClerkWebhookEvent) {
    const { data } = event
    const email = data.email_addresses?.[0]?.email_address
    const name = data.first_name
      ? `${data.first_name} ${data.last_name || ''}`.trim()
      : undefined

    await this.userSyncService.syncUser({
      clerkId: data.id,
      email: email ?? '',
      name,
      avatar: data.image_url,
      role: data.public_metadata?.role || 'BUYER'
    })
  }

  private handleUserDeleted(event: ClerkWebhookEvent) {
    this.logger.log(`User deleted: ${event.data.id}`)
  }
}
