import http from '@/lib/http'

export const STORE_API_PREFIX = '/store'

export interface StoreProfile {
  id: number
  name: string
  phone?: string
  address?: string
  provinceId?: number
  districtId?: number
  wardCode?: string
  description?: string | null
  status?: string
}

export const getStoreProfileApi = async (): Promise<StoreProfile | null> => {
  try {
    const response = await http.get<StoreProfile>(STORE_API_PREFIX)
    return response.data ?? null
  } catch {
    return null
  }
}
