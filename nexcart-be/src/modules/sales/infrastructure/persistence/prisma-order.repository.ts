import { BadRequestException, Injectable } from '@nestjs/common'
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

  async create(order: Order): Promise<Order> {
    const metadata = order.getOrderMetadata()
    if (!metadata) {
      throw new BadRequestException(
        'Order persistence metadata (buyerId, shopId, buyerAddressId) is required'
      )
    }

    const items = order.getItems()
    const missingSkus = items
      .filter((item) => !item.getVariantId())
      .map((item) => item.getSku())

    const variantIdBySku = new Map<string, number>()
    if (missingSkus.length > 0) {
      const variants = await this.prisma.productVariant.findMany({
        where: { sku: { in: missingSkus } },
        select: { id: true, sku: true }
      })
      for (const variant of variants) {
        variantIdBySku.set(variant.sku, variant.id)
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          orderCode: order.getOrderNumber(),
          idempotencyKey: metadata.idempotencyKey,
          status: OrderMapper.mapStatusToPrisma(order.getStatus()),
          finalPrice: order.getTotalAmount().getAmount(),
          shippingFee: metadata.shippingFee,
          shippingMethod: metadata.shippingMethod,
          note: metadata.note,
          buyerAddressId: metadata.buyerAddressId,
          buyerId: metadata.buyerId,
          shopId: metadata.shopId,
          orderItems: {
            create: items.map((item) => {
              const variantId =
                item.getVariantId() ?? variantIdBySku.get(item.getSku())
              if (!variantId) {
                throw new BadRequestException(
                  `Product variant not found for SKU: ${item.getSku()}`
                )
              }
              return {
                productVariantId: variantId,
                quantity: item.getQuantity(),
                priceAtPurchase: item.getUnitPrice().getAmount()
              }
            })
          }
        },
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
    })

    return OrderMapper.toDomain(created)
  }
}
