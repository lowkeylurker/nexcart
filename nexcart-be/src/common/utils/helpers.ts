/* eslint-disable no-console */
import { ConfigService } from '@nestjs/config'
import { Address, Order, OrderStatus } from '@prisma/client'
import crypto from 'crypto'
import nodemailer from 'nodemailer'

import {
  CreateOrderResponse,
  GhnDistrict,
  GhnOrder,
  GhnProvince,
  GhnWard
} from '~/common/providers/ghn.provider'
import { EnvConfig } from '~/config/env.config'

type ApiResponse<T> = {
  code: number
  message: string
  data: T
}

async function fetchJson<T>(
  ...args: Parameters<typeof fetch>
): Promise<ApiResponse<T>> {
  const res = await fetch(...args)
  if (!res.ok) {
    let errorBody: unknown
    try {
      // parse JSON response as unknown to avoid assigning `any`
      errorBody = (await res.json()) as unknown
    } catch {
      const text = await res.text()
      errorBody = { message: text || 'Lỗi không rõ', raw: text }
    }

    console.error('❌ Lỗi API', {
      status: res.status,
      statusText: res.statusText,
      errorBody
    })
    throw new Error('Fetch error')
  }
  return res.json() as Promise<ApiResponse<T>>
}

export const pagingSkipValue = (page: number, itemsPerPage: number): number => {
  if (!page || !itemsPerPage) return 0
  if (page <= 0 || itemsPerPage <= 0) return 0

  return (page - 1) * itemsPerPage
}

export const sendMail = (
  configService: ConfigService<EnvConfig>,
  email: string,
  subject: string,
  html: string
) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: configService.get('EMAIL_USER', { infer: true }),
      pass: configService.get('EMAIL_PASSWORD', { infer: true })
    }
  })

  const mailOptions = {
    from: configService.get('EMAIL_USER', { infer: true }),
    to: email,
    subject: subject,
    html: html
  }

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.log(error)
    } else {
      console.log('Email sent: ' + info.response)
    }
  })
}

export const generateSecureOTP = (length = 6): string => {
  const otp = crypto
    .randomInt(0, Math.pow(10, length))
    .toString()
    .padStart(length, '0')
  return otp
}

export const getNameDetailForGhn = async (
  configService: ConfigService<EnvConfig>,
  addr: Partial<Address>
) => {
  const { provinceId, districtId, wardCode, address } = addr
  const province_id = provinceId
  const district_id = districtId
  const ward_code = wardCode

  const listProvinces = (
    await fetchJson<GhnProvince[]>(
      'https://dev-online-gateway.ghn.vn/shiip/public-api/master-data/province',
      {
        headers: {
          token: configService.get('GHN_TOKEN_API') ?? ''
        }
      }
    )
  ).data

  const listDistrictsByProvince = (
    await fetchJson<GhnDistrict[]>(
      'https://dev-online-gateway.ghn.vn/shiip/public-api/master-data/district',
      {
        method: 'POST',
        headers: {
          token: configService.get<string>('GHN_TOKEN_API') ?? '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          province_id
        })
      }
    )
  ).data

  const listWardsByDistrict = (
    await fetchJson<GhnWard[]>(
      'https://dev-online-gateway.ghn.vn/shiip/public-api/master-data/ward?district_id',
      {
        method: 'POST',
        headers: {
          token: configService.get<string>('GHN_TOKEN_API') ?? '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          district_id
        })
      }
    )
  ).data

  const provinceName = listProvinces.find(
    (p) => p.ProvinceID === province_id
  )?.ProvinceName
  const districtName = listDistrictsByProvince.find(
    (d) => d.DistrictID === district_id
  )?.DistrictName
  const wardName = listWardsByDistrict.find(
    (w) => w.WardCode === ward_code
  )?.WardName

  return { address, wardName, districtName, provinceName }
}

export const createGhnOrder = async (
  configService: ConfigService,
  data: Partial<GhnOrder>
) => {
  console.log(data)
  return (
    await fetchJson<CreateOrderResponse>(
      'https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/create',
      {
        method: 'POST',
        headers: {
          token: configService.get<string>('GHN_TOKEN_API') ?? '',
          shop_id: configService.get<string>('GHN_SHOP_ID') ?? '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      }
    )
  ).data
}

export function normalizeIP(ip?: string): string | undefined {
  if (!ip) return undefined
  if (ip.startsWith('::ffff:')) return ip.replace('::ffff:', '')
  if (ip === '::1') return '127.0.0.1'
  return ip
}
export function areIPsEqual(ip1?: string, ip2?: string): boolean {
  const norm1 = normalizeIP(ip1)
  const norm2 = normalizeIP(ip2)
  return norm1 === norm2
}

export const mapOrderStatusAndNotificationContent = (data: Partial<Order>) => {
  switch (data.status) {
    case OrderStatus.SHIPPING:
      return `Đơn hàng ${data.id} đã bàn giao cho đơn vị vận chuyển và đang trên đường giao tới địa chỉ của bạn.`
    default:
      return ''
  }
}

export function generateSKU(): string {
  // Lấy 12 số đầu ngẫu nhiên
  const base = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 10).toString()
  ).join('')

  // Tính số kiểm tra (check digit) theo chuẩn EAN-13
  const digits = base.split('').map(Number)
  const sum = digits.reduce((acc, d, i) => acc + (i % 2 === 0 ? d : d * 3), 0)

  const checkDigit = (10 - (sum % 10)) % 10

  return base + checkDigit.toString()
}

export function generateOrderCode(): string {
  const prefix = 'ORD'

  // Lấy ngày hiện tại theo format YYYYMMDD
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const datePart = `${yyyy}${mm}${dd}`

  // Sinh số random 6 chữ số
  const randomPart = Math.floor(100000 + Math.random() * 900000)

  return `${prefix}${datePart}${randomPart}`
}
