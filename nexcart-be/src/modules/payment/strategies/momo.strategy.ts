import { ConfigService } from '@nestjs/config/dist/config.service'
import axios from 'axios'
import crypto from 'crypto'

import { CreatePaymentDto } from '../dtos/create-payment.dto'
import { MomoReturnQuery } from '../dtos/momo-return-query.dto'
import { IPaymentStrategy } from '../interfaces/payment-strategy.interface'
import { PaymentMethod } from '../payment.service'

import { EnvConfig } from '~/config/env.config'

export class MomoStrategy implements IPaymentStrategy {
  readonly name = PaymentMethod.MOMO

  constructor(private configService: ConfigService<EnvConfig>) {}

  async createPaymentUrl(params: CreatePaymentDto) {
    const momoPartnerCode =
      this.configService.get<string>('MOMO_PARTNER_CODE') ?? ''
    const momoAccessKey =
      this.configService.get<string>('MOMO_ACCESS_KEY') ?? ''
    const momoSecretKey =
      this.configService.get<string>('MOMO_SECRET_KEY') ?? ''
    const redirectUrl = this.configService.get<string>('MOMO_RETURN_URL') ?? ''
    const notifyUrl = this.configService.get<string>('MOMO_NOTIFY_URL') ?? ''
    // Tạo payload để gửi đến MoMo
    const orderInfo = 'Thanh toán đơn hàng qua MoMo'
    const amount = params.amount

    const requestId = momoPartnerCode + new Date().getTime()
    const orderId = requestId
    const extraData = Buffer.from(JSON.stringify(params)).toString('base64') // Có thể thêm thông tin bổ sung nếu cần
    const requestType = 'payWithATM'

    // Tạo chữ ký
    const rawSignature =
      'accessKey=' +
      momoAccessKey +
      '&amount=' +
      amount +
      '&extraData=' +
      extraData +
      '&ipnUrl=' +
      notifyUrl +
      '&orderId=' +
      orderId +
      '&orderInfo=' +
      orderInfo +
      '&partnerCode=' +
      momoPartnerCode +
      '&redirectUrl=' +
      redirectUrl +
      '&requestId=' +
      requestId +
      '&requestType=' +
      requestType
    const signature = crypto
      .createHmac('sha256', momoSecretKey)
      .update(rawSignature)
      .digest('hex')

    // Tạo body request
    const requestBody = JSON.stringify({
      partnerCode: momoPartnerCode,
      accessKey: momoAccessKey,
      requestId: requestId,
      amount: amount,
      orderId: orderId,
      orderInfo: orderInfo,
      redirectUrl: redirectUrl,
      ipnUrl: notifyUrl,
      extraData: extraData,
      requestType: requestType,
      signature: signature,
      lang: 'en'
    })

    const response = await axios.post(
      'https://test-payment.momo.vn/v2/gateway/api/create',
      requestBody,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    )
    return (response.data as { payUrl: string }).payUrl || ''
  }

  verifyWebhook(payload: MomoReturnQuery) {
    const { resultCode } = payload
    if (resultCode === '0') {
      return {
        success: true,
        message: 'Payment success'
      }
    }
    return {
      success: false,
      message: 'Payment failed'
    }
  }
}
