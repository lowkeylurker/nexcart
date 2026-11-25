import http from '@/lib/http'
import { User } from '@/types/entities/user'

export const USER_API_PREFIX = '/users'

export const getPublicSellerProfileApi = async (_sellerId: string) => {
  try {
    const response = await http.get<User>('/store')
    return response.data
  } catch {
    return null
  }
}
