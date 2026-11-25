import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common'
import { EventBus } from '@nestjs/cqrs'
import { OrderStatus, Prisma, Role, ShippingMethod } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { OrderPlacedEvent } from './application/events/order-placed.event'
import { Cart } from './domain/aggregates/cart.aggregate'
import { Order } from './domain/aggregates/order.aggregate'
import { OutOfStockError } from './domain/errors/out-of-stock.error'
import { ICartRepository } from './domain/ports/i-cart.repository'
import { ICatalogServiceAdapter } from './domain/ports/i-catalog-service.adapter'
import { IInventoryServiceAdapter } from './domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from './domain/ports/i-order.repository'
import { OrderDomainService } from './domain/services/order-domain.service'

export interface DirectOrderItemInput {
  sku: string
  quantity: number
}

export interface PlaceOrderInput {
  userId: string
  cartId?: string
  selectedSkus?: string[]
  directItems?: DirectOrderItemInput[]
  idempotencyKey?: string
  buyerAddressId?: number
  shippingMethod?: ShippingMethod
  shippingFee?: number
  note?: string
}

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
  orderCode: string
  userId: string
  totalAmount: number
  finalPrice: number
  shippingFee: number
  shippingMethod: ShippingMethod
  note: string | null
  status: string
  paymentStatus: string
  items: OrderItemDto[]
  createdAt: Date
  updatedAt: Date
}

export interface ListAdminOrdersInput {
  status?: OrderStatus
  search?: string
  page?: number
  limit?: number
}

/**
 * Coordinates order placement, customer order queries, and admin order fulfillment.
 */
@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name)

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

  async placeOrder(input: PlaceOrderInput): Promise<OrderDto> {
    if (input.idempotencyKey && this.prisma.order?.findUnique) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey }
      })
      if (existing) {
        const mapped = await this.orderRepository.findByOrderNumber(
          existing.orderCode
        )
        if (mapped) {
          return this.toOrderDto(mapped, {
            shippingFee: existing.shippingFee ?? 0,
            shippingMethod: existing.shippingMethod ?? ShippingMethod.GHN,
            note: existing.note ?? null
          })
        }
      }
    }

    let cart: Cart | null = null
    let checkoutItems: Array<{ sku: string; quantity: number }> = []

    if (input.directItems !== undefined) {
      if (!Array.isArray(input.directItems) || input.directItems.length === 0) {
        throw new BadRequestException('Direct checkout items cannot be empty')
      }

      const aggregated = new Map<string, number>()
      for (const item of input.directItems) {
        if (!item.sku || !item.sku.trim() || item.quantity < 1) {
          throw new BadRequestException(
            'Each direct order item requires a valid SKU and quantity >= 1'
          )
        }
        const sku = item.sku.trim()
        aggregated.set(sku, (aggregated.get(sku) ?? 0) + item.quantity)
      }
      checkoutItems = Array.from(aggregated.entries()).map(
        ([sku, quantity]) => ({ sku, quantity })
      )
    } else {
      cart = input.cartId
        ? await this.cartRepository.findById(input.cartId)
        : await this.cartRepository.findByUserId(input.userId)

      if (!cart) {
        throw new HttpException('Cart not found', HttpStatus.NOT_FOUND)
      }

      if (cart.getUserId() !== input.userId) {
        throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED)
      }

      if (cart.isEmpty()) {
        throw new HttpException('Cart is empty', HttpStatus.BAD_REQUEST)
      }

      const cartItems = cart.getItems()
      if (input.selectedSkus !== undefined) {
        const selectedSet = Array.from(new Set(input.selectedSkus))
        if (selectedSet.length === 0) {
          throw new BadRequestException(
            'At least one cart item must be selected'
          )
        }
        const cartItemBySku = new Map(cartItems.map((i) => [i.getSku(), i]))
        checkoutItems = selectedSet.map((sku) => {
          const matched = cartItemBySku.get(sku)
          if (!matched) {
            throw new BadRequestException(
              `Selected SKU not found in cart: ${sku}`
            )
          }
          return { sku, quantity: matched.getQuantity() }
        })
      } else {
        checkoutItems = cartItems.map((item) => ({
          sku: item.getSku(),
          quantity: item.getQuantity()
        }))
      }
    }

    const skus = checkoutItems.map((item) => item.sku)
    const productPrices = await this.catalogAdapter.getProductPrices(skus)

    for (const sku of skus) {
      if (!productPrices.has(sku)) {
        throw new BadRequestException(`Price info not found for SKU: ${sku}`)
      }
    }

    const itemsSubtotal = checkoutItems.reduce(
      (sum, item) => sum + productPrices.get(item.sku)!.price * item.quantity,
      0
    )
    const shippingMethod = input.shippingMethod ?? ShippingMethod.GHN
    const shippingFee =
      input.shippingFee !== undefined
        ? Math.max(0, Math.round(input.shippingFee))
        : itemsSubtotal >= 1_000_000
          ? 0
          : shippingMethod === ShippingMethod.GHTK
            ? 25_000
            : 30_000

    const firstInfo = Array.from(productPrices.values())[0]
    if (!firstInfo) {
      throw new BadRequestException('No price info resolved for order items')
    }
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

    const buyer = await this.prisma.buyer.findFirst({
      where: { user: { clerkId: input.userId } },
      include: { addresses: true }
    })

    if (!buyer) {
      throw new BadRequestException('Buyer profile not found')
    }

    const selectedAddress = input.buyerAddressId
      ? buyer.addresses.find((addr) => addr.id === input.buyerAddressId)
      : (buyer.addresses.find((addr) => addr.isDefault) ?? buyer.addresses[0])

    if (!selectedAddress) {
      throw new BadRequestException(
        'Valid buyer delivery address is required to place an order'
      )
    }

    const reservationRequests = checkoutItems.map((item) => ({
      sku: item.sku,
      amount: item.quantity,
      reason: `Order checkout for user ${input.userId}`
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

    try {
      const orderNumber = this.generateOrderNumber()

      const order = OrderDomainService.convertItemsToOrder(
        input.userId,
        checkoutItems,
        orderNumber,
        productPrices,
        {
          buyerId: buyer.id,
          shopId,
          buyerAddressId: selectedAddress.id,
          shippingMethod,
          shippingFee,
          note: input.note,
          idempotencyKey: input.idempotencyKey
        }
      )

      const savedOrder = await this.orderRepository.create(order)

      if (cart) {
        if (input.selectedSkus !== undefined) {
          for (const item of checkoutItems) {
            cart.removeItem(item.sku)
          }
          if (cart.isEmpty()) {
            cart.markAsCheckout()
          }
        } else {
          cart.markAsCheckout()
        }
        await this.cartRepository.save(cart)
      }

      this.eventBus.publish(
        new OrderPlacedEvent(
          savedOrder.getId(),
          savedOrder.getOrderNumber(),
          buyer.userId,
          savedOrder.getTotalAmount().getAmount()
        )
      )

      return this.toOrderDto(savedOrder, {
        shippingFee,
        shippingMethod,
        note: input.note ?? null
      })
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
          'Failed compensating stock release in OrderService.placeOrder',
          releaseError
        )
      }
      throw error
    }
  }

  async getAdminStats() {
    const [
      revenueAgg,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippingOrders,
      completedOrders,
      totalCustomers,
      totalProducts,
      recentOrders
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: {
          isDeleted: false,
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.FAIL] }
        },
        _sum: { finalPrice: true }
      }),
      this.prisma.order.count({ where: { isDeleted: false } }),
      this.prisma.order.count({
        where: { isDeleted: false, status: OrderStatus.PENDING }
      }),
      this.prisma.order.count({
        where: { isDeleted: false, status: OrderStatus.CONFIRMED }
      }),
      this.prisma.order.count({
        where: { isDeleted: false, status: OrderStatus.SHIPPING }
      }),
      this.prisma.order.count({
        where: { isDeleted: false, status: OrderStatus.SUCCESS }
      }),
      this.prisma.user.count({
        where: { isDeleted: false, role: Role.BUYER }
      }),
      this.prisma.product.count({ where: { isDeleted: false } }),
      this.prisma.order.findMany({
        where: { isDeleted: false },
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: {
            include: { user: { select: { name: true, email: true } } }
          }
        }
      })
    ])

    return {
      totalRevenue: revenueAgg._sum.finalPrice ?? 0,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippingOrders,
      completedOrders,
      totalCustomers,
      totalProducts,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        customerName: o.buyer.user.name || o.buyer.name || o.buyer.user.email,
        customerEmail: o.buyer.user.email,
        finalPrice: o.finalPrice,
        status: o.status,
        shippingMethod: o.shippingMethod,
        createdAt: o.createdAt
      }))
    }
  }

  async listAdminOrders(input: ListAdminOrdersInput) {
    const pageNum = Math.max(1, input.page ?? 1)
    const limitNum = Math.min(100, Math.max(1, input.limit ?? 20))
    const where: Prisma.OrderWhereInput = { isDeleted: false }

    if (input.status && Object.values(OrderStatus).includes(input.status)) {
      where.status = input.status
    }

    if (input.search?.trim()) {
      const q = input.search.trim()
      where.OR = [
        { orderCode: { contains: q, mode: 'insensitive' } },
        { buyer: { user: { email: { contains: q, mode: 'insensitive' } } } },
        { buyer: { user: { name: { contains: q, mode: 'insensitive' } } } }
      ]
    }

    const skip = (pageNum - 1) * limitNum
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: {
            include: { user: { select: { name: true, email: true } } }
          },
          buyerAddress: true,
          payment: true,
          orderItems: {
            include: {
              productVariant: {
                include: {
                  product: { select: { id: true, name: true, slug: true } }
                }
              }
            }
          }
        }
      }),
      this.prisma.order.count({ where })
    ])

    return {
      orders,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  }

  async updateOrderStatus(id: number, status: OrderStatus) {
    const existing = await this.prisma.order.findFirst({
      where: { id, isDeleted: false },
      include: {
        orderItems: {
          include: { productVariant: { select: { sku: true } } }
        }
      }
    })
    if (!existing) {
      throw new NotFoundException('Order not found')
    }

    if (
      existing.status === OrderStatus.CANCELLED ||
      existing.status === OrderStatus.SUCCESS
    ) {
      throw new BadRequestException(
        `Cannot transition order already in ${existing.status} state`
      )
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status }
    })

    if (status === OrderStatus.CANCELLED || status === OrderStatus.FAIL) {
      await this.inventoryAdapter.releaseStock(
        existing.orderItems.map((item) => ({
          sku: item.productVariant.sku,
          amount: item.quantity,
          reason: `Admin marked order ${existing.orderCode} as ${status}`
        }))
      )
    }

    return updated
  }

  async listUserOrders(userId: string) {
    const buyer = await this.prisma.buyer.findFirst({
      where: {
        user: { clerkId: userId }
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

  async getOrder(
    orderId?: string,
    orderNumber?: string,
    requesterBuyerId?: string,
    requesterRole?: Role
  ): Promise<OrderDto> {
    let order: Order | null = null

    if (orderId) {
      order = await this.orderRepository.findById(orderId)
    } else if (orderNumber) {
      order = await this.orderRepository.findByOrderNumber(orderNumber)
    } else {
      throw new HttpException('No identifier provided', HttpStatus.BAD_REQUEST)
    }

    if (!order) {
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND)
    }

    if (
      requesterRole &&
      requesterRole !== Role.ADMIN &&
      order.getUserId() !== requesterBuyerId
    ) {
      throw new ForbiddenException('You cannot access this order')
    }

    return this.toOrderDto(order)
  }

  private toOrderDto(
    order: Order,
    meta?: {
      shippingFee?: number
      shippingMethod?: ShippingMethod
      note?: string | null
    }
  ): OrderDto {
    const orderMeta = order.getOrderMetadata?.()
    const totalAmount = order.getTotalAmount?.()?.getAmount?.() ?? 0
    const items = (order.getItems?.() ?? []).map((item) => ({
      id: item.getId(),
      productId: item.getProductId(),
      sku: item.getSku(),
      productName: item.getProductName(),
      unitPrice: item.getUnitPrice().getAmount(),
      quantity: item.getQuantity(),
      subtotal: item.getQuantity() * item.getUnitPrice().getAmount()
    }))

    return {
      id: order.getId(),
      orderNumber: order.getOrderNumber(),
      orderCode: order.getOrderNumber(),
      userId: order.getUserId?.() ?? '',
      totalAmount,
      finalPrice: totalAmount,
      shippingFee: meta?.shippingFee ?? orderMeta?.shippingFee ?? 0,
      shippingMethod:
        meta?.shippingMethod ?? orderMeta?.shippingMethod ?? ShippingMethod.GHN,
      note: meta?.note ?? orderMeta?.note ?? null,
      status: order.getStatus?.() ?? 'PENDING_PAYMENT',
      paymentStatus: order.getPaymentStatus?.() ?? 'UNPAID',
      items,
      createdAt: order.getCreatedAt?.() ?? new Date(),
      updatedAt: order.getUpdatedAt?.() ?? new Date()
    }
  }

  private generateOrderNumber(): string {
    const now = new Date()
    const year = now.getFullYear()
    const timestamp = now.getTime()
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')

    return `ORD-${year}-${timestamp}-${random}`
  }
}
