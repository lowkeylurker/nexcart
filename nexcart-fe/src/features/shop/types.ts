import { ShopStatus } from '@/types/enums/shop-status'

import { Address } from '../address'

export interface Shop {
  id: number
  phone: string
  address: Address
  shortAddress: string
  status: ShopStatus
  createdAt: Date
  updatedAt: Date
}
