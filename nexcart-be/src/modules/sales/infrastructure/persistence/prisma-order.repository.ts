import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { OrderMapper } from './order.mapper'
import { Order } from '../../domain/aggregates/order.aggregate'
import { IOrderRepository } from '../../domain/ports/i-order.repository'

@Injectable()
export class PrismaOrderRepository implements IOrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Order | null> {
    const orderId = parseInt(id, 10)
    if (isNaN(orderId)) return null

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      }
    })

    if (!order) {
      return null
    }

    return OrderMapper.toDomain(order)
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    const order = await this.prisma.order.findUnique({
      where: { orderCode: orderNumber },
      include: {
        orderItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      }
    })

    if (!order) {
      return null
    }

    return OrderMapper.toDomain(order)
  }

  async findByUserId(userId: string): Promise<Order[]> {
    // Find buyer by clerkId
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: userId } }
    })

    if (!buyer) return []

    const orders = await this.prisma.order.findMany({
      where: { buyerId: buyer.id },
      include: {
        orderItems: {
          include: {
            productVariant: {
              include: { product: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return orders.map((order) => OrderMapper.toDomain(order))
  }

  async save(order: Order): Promise<Order> {
    const orderId = parseInt(order.getId(), 10)

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        finalPrice: order.getTotalAmount().getAmount(),
        status: OrderMapper.mapStatusToPrisma(order.getStatus())
      }
    })

    return this.findById(order.getId()) as Promise<Order>
  }

  async create(_order: Order): Promise<Order> {
    // Order creation is handled by PlaceOrderHandler directly
    // This method is kept for interface compliance
    throw new Error('Use PlaceOrderHandler to create orders')
  }
}
