import { Injectable } from '@nestjs/common'
import {
  Order as PrismaOrder,
  OrderItem as PrismaOrderItem,
  OrderStatus as PrismaOrderStatus,
  ProductVariant,
  Product
} from '@prisma/client'

import {
  Order,
  OrderStatus,
  PaymentStatus
} from '../../domain/aggregates/order.aggregate'
import { OrderItem } from '../../domain/entities/order-item.entity'
import { Money } from '../../domain/value-objects/money.vo'

type PrismaOrderItemWithVariant = PrismaOrderItem & {
  productVariant: ProductVariant & { product: Product }
}

type PrismaOrderWithItems = PrismaOrder & {
  orderItems?: PrismaOrderItemWithVariant[]
}

@Injectable()
export class OrderMapper {
  static toDomain(prismaOrder: PrismaOrderWithItems): Order {
    const order = new Order(
      prismaOrder.id.toString(),
      prismaOrder.orderCode,
      prismaOrder.buyerId,
      new Money(prismaOrder.finalPrice),
      this.mapStatusToDomain(prismaOrder.status),
      this.mapPaymentStatusFromOrderStatus(prismaOrder.status),
      prismaOrder.createdAt,
      prismaOrder.updatedAt
    )

    if (prismaOrder.orderItems) {
      const items = prismaOrder.orderItems.map(
        (item) =>
          new OrderItem(
            item.id.toString(),
            item.productVariant.productId.toString(),
            item.productVariant.sku,
            item.productVariant.product.name,
            new Money(item.priceAtPurchase),
            item.quantity,
            item.createdAt
          )
      )
      order.setItems(items)
    }

    return order
  }

  static mapStatusToDomain(status: PrismaOrderStatus): OrderStatus {
    const statusMap: Record<PrismaOrderStatus, OrderStatus> = {
      PENDING: 'PENDING_PAYMENT' as OrderStatus,
      CONFIRMED: 'PAID' as OrderStatus,
      SHIPPING: 'PAID' as OrderStatus,
      SUCCESS: 'COMPLETED' as OrderStatus,
      FAIL: 'CANCELLED' as OrderStatus,
      CANCELLED: 'CANCELLED' as OrderStatus
    }
    return statusMap[status] || ('PENDING_PAYMENT' as OrderStatus)
  }

  static mapStatusToPrisma(status: OrderStatus): PrismaOrderStatus {
    const statusMap: Record<OrderStatus, PrismaOrderStatus> = {
      PENDING_PAYMENT: 'PENDING',
      PAID: 'CONFIRMED',
      CANCELLED: 'CANCELLED',
      COMPLETED: 'SUCCESS'
    }
    return statusMap[status] || 'PENDING'
  }

  static mapPaymentStatusFromOrderStatus(
    status: PrismaOrderStatus
  ): PaymentStatus {
    if (
      status === 'SUCCESS' ||
      status === 'SHIPPING' ||
      status === 'CONFIRMED'
    ) {
      return 'PAID' as PaymentStatus
    }
    if (status === 'CANCELLED' || status === 'FAIL') {
      return 'REFUNDED' as PaymentStatus
    }
    return 'UNPAID' as PaymentStatus
  }
}
