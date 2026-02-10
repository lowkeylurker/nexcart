import { ApiProperty } from '@nestjs/swagger'
import { PaymentMethod } from '../payment.service'

export class CreatePaymentDto {
  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.STRIPE })
  method: PaymentMethod

  @ApiProperty({ example: 99.99, minimum: 0 })
  amount: number
}
