import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable
} from '@nestjs/common'
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs'
import { Role } from '@prisma/client'

import { GetOrderQuery } from './get-order.query'
import { IOrderRepository } from '../../domain/ports/i-order.repository'

export interface OrderItemDto {
  id: string
  productId: string
  sku: string
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface OrderDto {
  id: string
  orderNumber: string
  userId: string
  totalAmount: number
  status: string
  paymentStatus: string
  items: OrderItemDto[]
  createdAt: Date
  updatedAt: Date
}

@Injectable()
@QueryHandler(GetOrderQuery)
export class GetOrderHandler implements IQueryHandler<GetOrderQuery, OrderDto> {
  constructor(
    @Inject('IOrderRepository')
    private readonly orderRepository: IOrderRepository
  ) {}

  async execute(query: GetOrderQuery): Promise<OrderDto> {
    let order: any = null

    if (query.orderId) {
      order = await this.orderRepository.findById(query.orderId)
    } else if (query.orderNumber) {
      order = await this.orderRepository.findByOrderNumber(query.orderNumber)
    } else {
      throw new HttpException('No identifier provided', HttpStatus.BAD_REQUEST)
    }

    if (!order) {
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND)
    }

    if (
      query.requesterRole &&
      query.requesterRole !== Role.ADMIN &&
      order.userId !== query.requesterBuyerId
    ) {
      throw new ForbiddenException('You cannot access this order')
    }

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        sku: item.sku,
        productName: item.productName,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        subtotal: item.quantity * item.unitPrice
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    }
  }
}
