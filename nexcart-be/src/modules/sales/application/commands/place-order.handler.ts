import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs'

import { PlaceOrderCommand } from './place-order.command'
import { Order } from '../../domain/aggregates/order.aggregate'
import { OutOfStockError } from '../../domain/errors/out-of-stock.error'
import { ICartRepository } from '../../domain/ports/i-cart.repository'
import { ICatalogServiceAdapter } from '../../domain/ports/i-catalog-service.adapter'
import { IInventoryServiceAdapter } from '../../domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from '../../domain/ports/i-order.repository'
import { OrderDomainService } from '../../domain/services/order-domain.service'
import { OrderPlacedEvent } from '../events/order-placed.event'

@Injectable()
@CommandHandler(PlaceOrderCommand)
export class PlaceOrderHandler
  implements ICommandHandler<PlaceOrderCommand, Order>
{
  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository,
    @Inject('IOrderRepository')
    private readonly orderRepository: IOrderRepository,
    @Inject('IInventoryServiceAdapter')
    private readonly inventoryAdapter: IInventoryServiceAdapter,
    @Inject('ICatalogServiceAdapter')
    private readonly catalogAdapter: ICatalogServiceAdapter,
    private readonly eventBus: EventBus
  ) {}

  async execute(command: PlaceOrderCommand): Promise<Order> {
    // 1. Load Cart
    const cart = await this.cartRepository.findById(command.cartId)
    if (!cart) {
      throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
    }

    if (cart.getUserId() !== command.userId) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED)
    }

    if (cart.isEmpty()) {
      throw new HttpException('Cart is empty', HttpStatus.BAD_REQUEST)
    }

    // 2. Reserve Stock (Critical Integration Point)
    const reservationRequests = cart.getItems().map((item) => ({
      sku: item.getSku(),
      amount: item.getQuantity(),
      reason: `Order checkout for user ${command.userId}`
    }))

    try {
      await this.inventoryAdapter.reserveStock(reservationRequests)
    } catch (error) {
      if (error instanceof OutOfStockError) {
        throw new HttpException(
          {
            message: error.message,
            sku: error.sku,
            requested: error.requested,
            available: error.available
          },
          HttpStatus.BAD_REQUEST
        )
      }
      throw error
    }

    // 3. Get Product Prices from Catalog
    const skus = cart.getItems().map((item) => item.getSku())
    const productPrices = await this.catalogAdapter.getProductPrices(skus)

    // 4. Generate Order Number
    const orderNumber = await this.generateOrderNumber()

    // 5. Create Order from Cart
    const order = await OrderDomainService.convertCartToOrder(
      cart,
      orderNumber,
      productPrices
    )

    // 6. Save Order
    const savedOrder = await this.orderRepository.create(order)

    // 7. Mark Cart as Checkout
    cart.markAsCheckout()
    await this.cartRepository.save(cart)

    // 8. Publish Event
    this.eventBus.publish(
      new OrderPlacedEvent(
        savedOrder.getId(),
        savedOrder.getOrderNumber(),
        savedOrder.getUserId(),
        savedOrder.getTotalAmount().getAmount()
      )
    )

    return savedOrder
  }

  private async generateOrderNumber(): Promise<string> {
    const now = new Date()
    const year = now.getFullYear()
    const timestamp = now.getTime()
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')

    return `ORD-${year}-${timestamp}-${random}`
  }
}
