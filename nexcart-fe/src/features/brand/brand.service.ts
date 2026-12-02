import http from '@/lib/http'
import { Brand } from '@/types/entities/brand'

export const BRAND_API_PREFIX = '/brands'

export const getBrandsApi = async (categoryId?: number) => {
  const path =
    categoryId === undefined
      ? BRAND_API_PREFIX
      : `${BRAND_API_PREFIX}?categoryId=${categoryId}`
  const response = await http.get<Brand[]>(path)
  return response.data
}
