export class BuyerProfileResponseDto {
  user: {
    id: string
    email: string
    name: string
    avatar: string | null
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
