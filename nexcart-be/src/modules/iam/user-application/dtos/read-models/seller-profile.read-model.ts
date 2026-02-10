export class SellerProfileReadModel {
  constructor(
    readonly id: string,
    readonly sellerId: string,
    readonly user: {
      id: string
      name: string
      email: string
      avatar: string | null
    }
  ) {}
}
