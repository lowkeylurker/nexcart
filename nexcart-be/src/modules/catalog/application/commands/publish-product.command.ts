import { Role } from '@prisma/client'

export class PublishProductCommand {
  constructor(
    public readonly productId: number,
    public readonly sellerId: string | null,
    public readonly role: Role
  ) {}
}
