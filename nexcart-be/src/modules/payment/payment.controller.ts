import {
  Controller,
  Post,
  Body,
  Param,
  Headers,
  HttpCode,
  UseGuards
} from '@nestjs/common'
import { CommandBus } from '@nestjs/cqrs'

import { HandleWebhookCommand } from './application/commands/handle-webhook.command'
import { InitializePaymentCommand } from './application/commands/initialize-payment.command'
import { InitializePaymentDto } from './application/dtos/payment.dto'

import {
  ClerkUser,
  CurrentUser
} from '~/modules/iam/infrastructure/decorators/current-user.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

@Controller('payments')
export class PaymentController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('init')
  @UseGuards(ClerkAuthGuard)
  async initializePayment(
    @CurrentUser() user: ClerkUser,
    @Body() dto: InitializePaymentDto,
    @Headers('x-idempotency-key') idempotencyKey: string
  ) {
    const command = new InitializePaymentCommand(
      dto.orderId,
      user.clerkId,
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
