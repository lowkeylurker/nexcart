import { Role } from '@prisma/client'

export class PublishProductCommand {
  constructor(
    public readonly productId: number,
    public readonly role: Role
  ) {}
}
