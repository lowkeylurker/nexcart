import { IsNotEmpty } from 'class-validator'

export class MomoReturnQuery {
  @IsNotEmpty()
  partnerCode: string

  @IsNotEmpty()
  requestId: string

  @IsNotEmpty()
  amount: string

  @IsNotEmpty()
  orderId: string

  @IsNotEmpty()
  orderInfo: string

  @IsNotEmpty()
  orderType: string

  @IsNotEmpty()
  transId: string

  @IsNotEmpty()
  resultCode: string

  @IsNotEmpty()
  message: string

  @IsNotEmpty()
  payType: string

  @IsNotEmpty()
  responseTime: string

  @IsNotEmpty()
  extraData: string

  @IsNotEmpty()
  signature: string
}
