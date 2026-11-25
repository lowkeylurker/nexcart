import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  Post
} from '@nestjs/common'

import { InitializePaymentDto } from './application/dtos/payment.dto'
import { PaymentService } from './payment.service'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'
import { CurrentUser } from '~/modules/iam/infrastructure/decorators/current-user.decorator'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('init')
  async initializePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InitializePaymentDto,
    @Headers('x-idempotency-key') idempotencyKey: string
  ) {
    const result = await this.paymentService.initializePayment({
      orderId: dto.orderId,
      userId: requireClerkId(user),
      amount: dto.amount,
      currency: dto.currency || 'VND',
      method: dto.method,
      idempotencyKey: idempotencyKey || `${dto.orderId}_${Date.now()}`
    })

    return {
      success: true,
      data: result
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
    await this.paymentService.handleWebhook(provider, payload, headers)

    return {
      success: true,
      message: 'Webhook processed'
    }
  }
}
