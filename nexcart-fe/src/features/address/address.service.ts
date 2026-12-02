import http from '@/lib/http'
import { Address, ApiAddress } from '@/types/entities/address'

export const ADDRESS_API_PREFIX = '/addresses'

export interface CreateAddressPayload {
  address: string
  provinceId?: number
  districtId?: number
  wardCode?: string
  province_id?: number
  district_id?: number
  ward_code?: string
  isDefault?: boolean
}

function normalizeAddress(raw: ApiAddress | Address): Address {
  const provinceId =
    'provinceId' in raw && raw.provinceId !== undefined
      ? raw.provinceId
      : (raw as Address).province_id
  const districtId =
    'districtId' in raw && raw.districtId !== undefined
      ? raw.districtId
      : (raw as Address).district_id
  const wardCode =
    'wardCode' in raw && raw.wardCode !== undefined
      ? raw.wardCode
      : (raw as Address).ward_code
  const isDefault =
    'isDefault' in raw && raw.isDefault !== undefined
      ? raw.isDefault
      : (raw as Address).is_default

  return {
    id: raw.id,
    address: raw.address,
    provinceId,
    districtId,
    wardCode,
    isDefault,
    province_id: provinceId ?? 0,
    district_id: districtId ?? 0,
    ward_code: wardCode ?? '',
    is_default: Boolean(isDefault)
  }
}

export const getAddressesApi = async (token?: string, signal?: AbortSignal): Promise<Address[]> => {
  const response = await http.get<ApiAddress[]>(ADDRESS_API_PREFIX, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal
  })
  return (response.data || []).map(normalizeAddress)
}

export const createAddressApi = async (data: CreateAddressPayload, token?: string) => {
  const payload = {
    address: data.address,
    provinceId: data.provinceId ?? data.province_id ?? 202,
    districtId: data.districtId ?? data.district_id ?? 1442,
    wardCode: data.wardCode ?? data.ward_code ?? '20101',
    isDefault: data.isDefault
  }
  const response = await http.post<ApiAddress[]>(
    `${ADDRESS_API_PREFIX}/create`,
    payload,
    { credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : undefined }
  )
  return (response.data || []).map(normalizeAddress)
}

export const updateAddressApi = async (
  id: number,
  data: CreateAddressPayload
) => {
  const payload = {
    address: data.address,
    provinceId: data.provinceId ?? data.province_id ?? 202,
    districtId: data.districtId ?? data.district_id ?? 1442,
    wardCode: data.wardCode ?? data.ward_code ?? '20101',
    isDefault: data.isDefault
  }
  const response = await http.put<ApiAddress[]>(
    `${ADDRESS_API_PREFIX}/${id}`,
    payload,
    { credentials: 'include' }
  )
  return (response.data || []).map(normalizeAddress)
}

export const setDefaultAddressApi = async (id: number) => {
  const response = await http.patch<ApiAddress[]>(
    `${ADDRESS_API_PREFIX}/${id}/default`,
    {},
    { credentials: 'include' }
  )
  return (response.data || []).map(normalizeAddress)
}

export const deleteAddressApi = async (id: number) => {
  const response = await http.delete<ApiAddress[]>(
    `${ADDRESS_API_PREFIX}/${id}`,
    { credentials: 'include' }
  )
  return (response.data || []).map(normalizeAddress)
}
