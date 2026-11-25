import { QueryClient } from '@tanstack/react-query'

import {
  getListDistrictsByProvinceIdApi,
  getListProvincesApi,
  getListWardsByDistrictIdApi
} from '@/features/ghn/ghn.service'
import { ghnKeys } from '@/features/ghn/queries'
import { Address } from '@/types/entities/address'
import { NotificationType } from '@/types/enums/notification-type'

export const getAddressString = async (
  addr: Address,
  queryClient?: QueryClient
) => {
  const province_id = addr.province_id || addr.provinceId || 0
  const district_id = addr.district_id || addr.districtId || 0
  const ward_code = addr.ward_code || addr.wardCode || ''
  const { address } = addr

  if (!province_id || !district_id || !ward_code) {
    return address
  }

  try {
    const listProvinces = queryClient
      ? await queryClient.fetchQuery({
          queryKey: ghnKeys.provinces(),
          queryFn: () => getListProvincesApi()
        })
      : await getListProvincesApi()

    const listDistrictsByProvinceId = queryClient
      ? await queryClient.fetchQuery({
          queryKey: ghnKeys.districts(province_id),
          queryFn: () => getListDistrictsByProvinceIdApi(province_id)
        })
      : await getListDistrictsByProvinceIdApi(province_id)

    const listWardsByDistrictId = queryClient
      ? await queryClient.fetchQuery({
          queryKey: ghnKeys.wards(district_id),
          queryFn: () => getListWardsByDistrictIdApi(district_id)
        })
      : await getListWardsByDistrictIdApi(district_id)

    const provinceName = listProvinces?.find(
      (p) => p.ProvinceID === province_id
    )?.ProvinceName
    const districtName = listDistrictsByProvinceId?.find(
      (d) => d.DistrictID === district_id
    )?.DistrictName
    const wardName = listWardsByDistrictId?.find(
      (w) => w.WardCode === ward_code
    )?.WardName

    const parts = [address, wardName, districtName, provinceName].filter(Boolean)
    return parts.length > 0 ? parts.join(', ') : address
  } catch {
    return address
  }
}

export const mapNotificationTypeToToastInfo = (type: NotificationType) => {
  switch (type) {
    case NotificationType.ORDER_STATUS_UPDATE:
      return 'Đơn hàng của bạn có cập nhật mới!'

    default:
      break
  }
}

export const mapNotificationTypeToTitle = (type: NotificationType) => {
  switch (type) {
    case NotificationType.ORDER_STATUS_UPDATE:
      return 'Cập nhật trạng thái đơn hàng'

    default:
      break
  }
}

export const normalizeDate = (date: Date) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export const categorizeDate = (inputDate: Date) => {
  const today = normalizeDate(new Date())
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)

  const input = normalizeDate(new Date(inputDate))

  if (input.getTime() === today.getTime()) {
    return 0
  } else if (input.getTime() === yesterday.getTime()) {
    return 1
  } else if (input < yesterday) {
    return 2
  } else {
    return 3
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

export function objectToFormData(
  obj: Record<string, string | Date | File>
): FormData {
  const formData = new FormData()
  for (const key in obj) {
    if (obj[key] !== undefined && obj[key] !== null) {
      formData.append(
        key,
        obj[key] instanceof Date ? obj[key].toISOString() : obj[key]
      )
    }
  }
  return formData
}
