import { type Prisma } from '@prisma/client'

import { Cart } from '../aggregates/cart.aggregate'

export interface ICartRepository {
  findById(id: string, tx?: Prisma.TransactionClient): Promise<Cart | null>
  findByUserId(
    userId: string,
    tx?: Prisma.TransactionClient
  ): Promise<Cart | null>
  findBySessionId(sessionId: string): Promise<Cart | null>
  save(cart: Cart, tx?: Prisma.TransactionClient): Promise<Cart>
  create(cart: Cart, tx?: Prisma.TransactionClient): Promise<Cart>
}
