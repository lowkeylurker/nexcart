import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger
} from '@nestjs/common'
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs'
import { ShippingMethod } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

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
  private readonly logger = new Logger(PlaceOrderHandler.name)

  constructor(
    @Inject('ICartRepository')
    private readonly cartRepository: ICartRepository,
    @Inject('IOrderRepository')
    private readonly orderRepository: IOrderRepository,
    @Inject('IInventoryServiceAdapter')
    private readonly inventoryAdapter: IInventoryServiceAdapter,
    @Inject('ICatalogServiceAdapter')
    private readonly catalogAdapter: ICatalogServiceAdapter,
    private readonly eventBus: EventBus,
    private readonly prisma: PrismaService
  ) {}

  async execute(command: PlaceOrderCommand): Promise<Order> {
    if (command.idempotencyKey && this.prisma.order?.findUnique) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey: command.idempotencyKey }
      })
      if (existing) {
        const mapped = await this.orderRepository.findByOrderNumber(
          existing.orderCode
        )
        if (mapped) return mapped
      }
    }

    // 1. Load and validate Cart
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

    // 2. Resolve Catalog prices and singleton active Shop
    const skus = cart.getItems().map((item) => item.getSku())
    const productPrices = await this.catalogAdapter.getProductPrices(skus)

    for (const sku of skus) {
      if (!productPrices.has(sku)) {
        throw new BadRequestException(`Price info not found for SKU: ${sku}`)
      }
    }

    const firstInfo = productPrices.values().next().value!
    let shopId = firstInfo.shopId
    if (!shopId && this.prisma.shop?.findFirst) {
      const activeShop = await this.prisma.shop.findFirst({
        where: { isDeleted: false },
        orderBy: { id: 'asc' },
        select: { id: true }
      })
      shopId = activeShop?.id ?? null
    }
    if (!shopId) {
      throw new BadRequestException('No active store found for order placement')
    }

    // 3. Resolve Buyer and owned delivery Address
    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: command.userId } },
      include: { addresses: true }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer profile not found')
    }

    const selectedAddress = command.buyerAddressId
      ? buyer.addresses.find((addr) => addr.id === command.buyerAddressId)
      : (buyer.addresses.find((addr) => addr.isDefault) ?? buyer.addresses[0])

    if (!selectedAddress) {
      throw new BadRequestException(
        'Valid buyer delivery address is required to place an order'
      )
    }

    // 4. Reserve Stock (automatically rolls back partial batch on SKU failure)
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

    // 5. Persist Order + Checkout Cart with compensating stock release on error
    try {
      const orderNumber = await this.generateOrderNumber()

      const order = await OrderDomainService.convertCartToOrder(
        cart,
        orderNumber,
        productPrices,
        {
          buyerId: buyer.id,
          shopId,
          buyerAddressId: selectedAddress.id,
          shippingMethod: command.shippingMethod ?? ShippingMethod.GHN,
          shippingFee: command.shippingFee ?? 0,
          note: command.note,
          idempotencyKey: command.idempotencyKey
        }
      )

      const savedOrder = await this.orderRepository.create(order)

      cart.markAsCheckout()
      await this.cartRepository.save(cart)

      this.eventBus.publish(
        new OrderPlacedEvent(
          savedOrder.getId(),
          savedOrder.getOrderNumber(),
          buyer.userId,
          savedOrder.getTotalAmount().getAmount()
        )
      )

      return savedOrder
    } catch (error) {
      try {
        await this.inventoryAdapter.releaseStock(
          reservationRequests.map((r) => ({
            ...r,
            reason: `Compensating release after order placement failure: ${r.reason}`
          }))
        )
      } catch (releaseError) {
        this.logger.error(
          'Failed compensating stock release in PlaceOrderHandler',
          releaseError
        )
      }
      throw error
    }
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
