import { IsEnum, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator'

export class InitializePaymentDto {
  @IsNotEmpty()
  @IsString()
  orderId: string

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  amount: number

  @IsEnum(['STRIPE', 'MOMO', 'COD'])
  @IsNotEmpty()
  method: string

  @IsString()
  currency?: string = 'VND'
}

export class HandleWebhookDto {
  provider: string
  payload: any
  headers: any
}
