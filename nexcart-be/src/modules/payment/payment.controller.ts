import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  Post
} from '@nestjs/common'
import { CommandBus } from '@nestjs/cqrs'

import { HandleWebhookCommand } from './application/commands/handle-webhook.command'
import { InitializePaymentCommand } from './application/commands/initialize-payment.command'
import { InitializePaymentDto } from './application/dtos/payment.dto'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'
import { CurrentUser } from '~/modules/iam/infrastructure/decorators/current-user.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('payments')
export class PaymentController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('init')
  async initializePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InitializePaymentDto,
    @Headers('x-idempotency-key') idempotencyKey: string
  ) {
    const command = new InitializePaymentCommand(
      dto.orderId,
      requireClerkId(user),
      dto.amount,
      dto.currency || 'VND',
      dto.method,
      idempotencyKey || `${dto.orderId}_${Date.now()}`
    )

    const result: unknown = await this.commandBus.execute(command)

    return {
      success: true,
      data: result as Record<string, unknown>
    }
  }

  @Public()
  @Post('webhook/:provider')
  @HttpCode(200)
  async handleWebhook(
    @Param('provider') provider: string,
    @Body() payload: unknown,
    @Headers() headers: Record<string, string | string[] | undefined>
  ) {
    const command = new HandleWebhookCommand(provider, payload, headers)

    await this.commandBus.execute(command)

    return {
      success: true,
      message: 'Webhook processed'
    }
  }
}
