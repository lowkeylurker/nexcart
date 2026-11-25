import { Role } from '@prisma/client'

export class GetOrderQuery {
  constructor(
    public readonly orderId?: string,
    public readonly orderNumber?: string,
    public readonly requesterBuyerId?: string | null,
    public readonly requesterRole?: Role
  ) {}
}
