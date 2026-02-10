export class SellerProfileResponseDto {
  id: string
  sellerId: string
  user: {
    id: string
    name: string
    email: string
    avatar: string | null
  }
}
