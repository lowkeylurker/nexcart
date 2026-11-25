import { Role } from '@prisma/client'

export class BuyerProfileResponseDto {
  user: {
    id: string
    email: string
    name: string
    avatar: string | null
    role?: Role
  }
  phone: string | null
  defaultAddress: {
    id: number
    street: string
    city: string
    postalCode: string
    isDefault: boolean
  } | null
}
