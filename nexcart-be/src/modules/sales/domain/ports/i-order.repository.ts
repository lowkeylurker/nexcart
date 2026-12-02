import { type Prisma } from '@prisma/client'

import { Order } from '../aggregates/order.aggregate'

export interface IOrderRepository {
  findById(
    id: string,
    options?: { forPaymentEvent: boolean }
  ): Promise<Order | null>
  findByOrderNumber(
    orderNumber: string,
    tx?: Prisma.TransactionClient
  ): Promise<Order | null>
  findByUserId(userId: string): Promise<Order[]>
  save(order: Order): Promise<Order>
  create(order: Order, tx?: Prisma.TransactionClient): Promise<Order>
}
