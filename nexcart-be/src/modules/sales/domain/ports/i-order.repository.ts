import { Order } from '../aggregates/order.aggregate'

export interface IOrderRepository {
  findById(id: string): Promise<Order | null>
  findByOrderNumber(orderNumber: string): Promise<Order | null>
  findByUserId(userId: string): Promise<Order[]>
  save(order: Order): Promise<Order>
  create(order: Order): Promise<Order>
}
