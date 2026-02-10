import { Cart } from '../aggregates/cart.aggregate'

export interface ICartRepository {
  findById(id: string): Promise<Cart | null>
  findByUserId(userId: string): Promise<Cart | null>
  findBySessionId(sessionId: string): Promise<Cart | null>
  save(cart: Cart): Promise<Cart>
  create(cart: Cart): Promise<Cart>
}
