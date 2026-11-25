import { Role } from '@prisma/client'

export class BuyerProfileReadModel {
  constructor(
    readonly user: {
      id: string
      email: string
      name: string
      avatar: string | null
      role?: Role
    },
    readonly phone: string | null,
    readonly defaultAddress: {
      id: number
      street: string
      city: string
      postalCode: string
      isDefault: boolean
    } | null
  ) {}
}
