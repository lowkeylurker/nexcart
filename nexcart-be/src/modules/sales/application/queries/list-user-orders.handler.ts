import { Injectable } from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ListUserOrdersQuery } from './list-user-orders.query'

@Injectable()
@QueryHandler(ListUserOrdersQuery)
export class ListUserOrdersHandler
  implements IQueryHandler<ListUserOrdersQuery>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListUserOrdersQuery) {
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: query.userId }
      }
    })

    if (!buyer) {
      return []
    }

    const orders = await this.prisma.order.findMany({
      where: {
        buyerId: buyer.id,
        isDeleted: false
      },
      include: {
        orderItems: {
          include: {
            productVariant: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    thumbnailUrl: true
                  }
                }
              }
            }
          }
        },
        shop: {
          select: {
            id: true,
            name: true,
            phone: true,
            address: true
          }
        },
        buyerAddress: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return orders.map((order) => ({
      id: order.id,
      orderCode: order.orderCode,
      status: order.status,
      finalPrice: order.finalPrice,
      shippingFee: order.shippingFee,
      shippingMethod: order.shippingMethod,
      note: order.note,
      createdAt: order.createdAt,
      shop: order.shop,
      buyerAddress: order.buyerAddress,
      orderItems: order.orderItems.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        priceAtPurchase: item.priceAtPurchase,
        productVariant: item.productVariant
      }))
    }))
  }
}
