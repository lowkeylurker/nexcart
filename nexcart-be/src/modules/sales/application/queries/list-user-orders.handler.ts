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
    // Get buyer by clerkId (from user)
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
        seller: {
          select: {
            id: true,
            name: true
          }
        },
        shop: {
          select: {
            id: true,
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
      seller: order.seller,
      shop: order.shop,
      buyerAddress: order.buyerAddress,
      orderItems: order.orderItems.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        priceAtPurchase: item.priceAtPurchase,
        productVariant: {
          id: item.productVariant.id,
          name: item.productVariant.name,
          sku: item.productVariant.sku,
          price: item.productVariant.price,
          imageUrl: item.productVariant.imageUrl,
          product: item.productVariant.product
        }
      }))
    }))
  }
}
