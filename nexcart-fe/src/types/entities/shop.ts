import { ShopStatus } from '../enums/shop-status'

import { Address } from './address'

export interface Shop {
  id: number
  name?: string
  phone: string
  address: Address
  short_address: string
  status: ShopStatus
  created_at: Date
  updated_at: Date
}
