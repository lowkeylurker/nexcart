import { CreatePaymentDto } from '../dtos/create-payment.dto'
import { PaymentMethod } from '../payment.service'

export interface IPaymentStrategy {
  readonly name: PaymentMethod // <--- Add this
  createPaymentUrl(params: CreatePaymentDto): Promise<string>
  verifyWebhook(
    payload: any
  ):
    | { success: boolean; message: string }
    | Promise<{ success: boolean; message: string }>
}
