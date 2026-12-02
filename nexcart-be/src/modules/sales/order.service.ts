import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common'
import { Cron } from '@nestjs/schedule'
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  Role,
  ShippingMethod
} from '@prisma/client'
import { createHash } from 'node:crypto'
import { PrismaService } from 'prisma/prisma.service'
import { serializableTransaction } from 'prisma/serializable-transaction'

import { Cart } from './domain/aggregates/cart.aggregate'
import { Order } from './domain/aggregates/order.aggregate'
import { ICartRepository } from './domain/ports/i-cart.repository'
import { ICatalogServiceAdapter } from './domain/ports/i-catalog-service.adapter'
import { IInventoryServiceAdapter } from './domain/ports/i-inventory-service.adapter'
import { IOrderRepository } from './domain/ports/i-order.repository'
import { OrderDomainService } from './domain/services/order-domain.service'
import { OrderMapper } from './infrastructure/persistence/order.mapper'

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
  codInitialized: boolean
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
    private readonly prisma: PrismaService
  ) {}

  async placeOrder(input: PlaceOrderInput): Promise<OrderDto> {
    if (
      input.directItems != null &&
      (input.cartId != null || input.selectedSkus != null)
    ) {
      throw new BadRequestException('Choose cart checkout or direct checkout')
    }

    let cartId: string | undefined
    if (input.cartId != null) {
      const parsedCartId = Number(input.cartId)
      if (
        !/^\d+$/.test(input.cartId) ||
        parsedCartId <= 0 ||
        parsedCartId > 2_147_483_647
      ) {
        throw new BadRequestException('Invalid cartId')
      }
      cartId = String(parsedCartId)
    }

    const directItems =
      input.directItems == null
        ? undefined
        : this.normalizeDirectItems(input.directItems)
    const selectedSkus =
      input.selectedSkus == null
        ? undefined
        : Array.from(
            new Set(input.selectedSkus.map((sku) => sku.trim()))
          ).sort()
    const shippingMethod = input.shippingMethod ?? ShippingMethod.GHN
    const note = input.note?.trim() || null
    const fingerprint =
      input.idempotencyKey != null
        ? createHash('sha256')
            .update(
              JSON.stringify({
                cartId: cartId ?? null,
                selectedSkus: selectedSkus ?? null,
                directItems: directItems ?? null,
                buyerAddressId: input.buyerAddressId ?? null,
                shippingMethod,
                note
              })
            )
            .digest('hex')
        : undefined

    return serializableTransaction(
      this.prisma,
      async (tx) => {
        const buyer = await tx.buyer.findFirst({
          where: { user: { clerkId: input.userId } },
          include: { addresses: true }
        })
        if (!buyer) {
          throw new BadRequestException('Buyer profile not found')
        }

        if (input.idempotencyKey != null) {
          const existing = await tx.order.findUnique({
            where: {
              buyerId_idempotencyKey: {
                buyerId: buyer.id,
                idempotencyKey: input.idempotencyKey
              }
            }
          })
          if (existing) {
            if (existing.checkoutFingerprint !== fingerprint) {
              throw new ConflictException('Checkout key already used')
            }
            const order = await this.orderRepository.findByOrderNumber(
              existing.orderCode,
              tx
            )
            if (!order) throw new NotFoundException('Order not found')
            return this.toOrderDto(order)
          }
        }

        const cart = directItems
          ? null
          : await this.loadCheckoutCart(input.userId, cartId, tx)
        const checkoutItems =
          directItems ?? this.selectCartItems(cart!, selectedSkus)
        const address =
          input.buyerAddressId != null
            ? buyer.addresses.find(
                (candidate) => candidate.id === input.buyerAddressId
              )
            : (buyer.addresses.find((candidate) => candidate.isDefault) ??
              buyer.addresses[0])
        if (!address) {
          throw new BadRequestException(
            'Valid buyer delivery address is required to place an order'
          )
        }

        const skus = checkoutItems.map((item) => item.sku)
        const productPrices = await this.catalogAdapter.getProductPrices(
          skus,
          tx
        )
        for (const sku of skus) {
          if (!productPrices.has(sku)) {
            throw new BadRequestException(
              `Price info not found for SKU: ${sku}`
            )
          }
        }

        const shop = await tx.shop.findFirst({
          where: { isDeleted: false, status: 'ACTIVE' },
          orderBy: { id: 'asc' },
          select: { id: true }
        })
        if (!shop) {
          throw new BadRequestException(
            'No active store found for order placement'
          )
        }

        const itemsSubtotal = checkoutItems.reduce(
          (sum, item) =>
            sum + productPrices.get(item.sku)!.price * item.quantity,
          0
        )
        const shippingFee =
          itemsSubtotal >= 1_000_000
            ? 0
            : shippingMethod === ShippingMethod.GHTK
              ? 25_000
              : 30_000
        const orderNumber = this.generateOrderNumber()
        const order = OrderDomainService.convertItemsToOrder(
          input.userId,
          checkoutItems,
          orderNumber,
          productPrices,
          {
            buyerId: buyer.id,
            shopId: shop.id,
            buyerAddressId: address.id,
            shippingMethod,
            shippingFee,
            note: note ?? undefined,
            idempotencyKey: input.idempotencyKey,
            checkoutFingerprint: fingerprint,
            codInitExpiresAt: new Date(Date.now() + 30 * 60 * 1000)
          }
        )

        await this.inventoryAdapter.reserveStock(
          checkoutItems.map((item) => ({
            sku: item.sku,
            amount: item.quantity,
            reason: `Reserve for order ${orderNumber}`
          })),
          tx
        )

        const savedOrder = await this.orderRepository.create(order, tx)
        if (cart) {
          for (const item of checkoutItems) {
            cart.removeItem(item.sku)
          }
          await this.cartRepository.save(cart, tx)
        }

        return this.toOrderDto(savedOrder)
      },
      true
    )
  }

  private normalizeDirectItems(
    items: DirectOrderItemInput[]
  ): DirectOrderItemInput[] {
    if (items.length === 0) {
      throw new BadRequestException('Direct checkout items cannot be empty')
    }
    const aggregated = new Map<string, number>()
    for (const item of items) {
      const sku = item.sku?.trim()
      if (!sku || !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        throw new BadRequestException(
          'Each direct order item requires a valid SKU and quantity >= 1'
        )
      }
      const quantity = (aggregated.get(sku) ?? 0) + item.quantity
      if (!Number.isSafeInteger(quantity)) {
        throw new BadRequestException('Invalid checkout quantity')
      }
      aggregated.set(sku, quantity)
    }
    return [...aggregated.keys()].sort().map((sku) => ({
      sku,
      quantity: aggregated.get(sku)!
    }))
  }

  private async loadCheckoutCart(
    userId: string,
    cartId: string | undefined,
    tx: Prisma.TransactionClient
  ): Promise<Cart> {
    const cart = cartId
      ? await this.cartRepository.findById(cartId, tx)
      : await this.cartRepository.findByUserId(userId, tx)
    if (!cart) {
      throw new NotFoundException('Cart not found')
    }
    if (cart.getUserId() !== userId) {
      throw new HttpException(
        'You do not own this cart',
        HttpStatus.UNAUTHORIZED
      )
    }
    if (cart.isEmpty()) {
      throw new BadRequestException('Cart is empty')
    }
    return cart
  }

  private selectCartItems(
    cart: Cart,
    selectedSkus?: string[]
  ): DirectOrderItemInput[] {
    const items = new Map(
      cart.getItems().map((item) => [item.getSku(), item.getQuantity()])
    )
    const skus = selectedSkus ?? [...items.keys()].sort()
    if (skus.length === 0) {
      throw new BadRequestException('At least one cart item must be selected')
    }
    return skus.map((sku) => {
      const quantity = items.get(sku)
      if (quantity === undefined) {
        throw new BadRequestException(`Selected SKU not found in cart: ${sku}`)
      }
      return { sku, quantity }
    })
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
      orders: orders.map((order) => ({
        ...order,
        allowedTransitions: this.allowedTransitions(order)
      })),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  }

  async updateOrderStatus(id: number, status: OrderStatus) {
    return this.transitionOrder(id, status)
  }

  @Cron('0 * * * * *', { waitForCompletion: true })
  async expireCodReservations() {
    const deadline = new Date()
    let cursor = 0
    while (true) {
      const orders = await this.prisma.order.findMany({
        where: {
          id: { gt: cursor },
          status: OrderStatus.PENDING,
          isDeleted: false,
          codInitExpiresAt: { lte: deadline },
          payment: { is: null }
        },
        select: { id: true },
        orderBy: { id: 'asc' },
        take: 100
      })
      for (const order of orders) {
        try {
          await this.transitionOrder(order.id, OrderStatus.CANCELLED, deadline)
        } catch (error) {
          this.logger.error(`Could not expire COD order ${order.id}`, error)
        }
      }
      if (orders.length < 100) return
      cursor = orders[orders.length - 1].id
    }
  }

  private async transitionOrder(
    id: number,
    status: OrderStatus,
    expiryCutoff?: Date
  ) {
    return serializableTransaction(this.prisma, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id, isDeleted: false },
        include: {
          payment: true,
          orderItems: {
            include: { productVariant: { select: { sku: true } } }
          }
        }
      })
      if (!order) throw new NotFoundException('Order not found')
      if (expiryCutoff) {
        if (
          order.status !== OrderStatus.PENDING ||
          order.payment ||
          !order.codInitExpiresAt ||
          order.codInitExpiresAt > expiryCutoff
        )
          return order
      }
      const { orderItems, payment, ...snapshot } = order
      if (
        !order.codInitExpiresAt &&
        (!payment || payment.method === PaymentMethod.COD)
      ) {
        throw new ConflictException('Legacy order requires reconciliation')
      }
      if (order.status === status) return snapshot
      if (!this.allowedTransitions(order).includes(status)) {
        throw new ConflictException(
          `Cannot transition order from ${order.status} to ${status}`
        )
      }

      const updated = await tx.order.update({ where: { id }, data: { status } })
      const stockItems = orderItems
        .map((item) => ({
          sku: item.productVariant.sku,
          amount: item.quantity,
          reason: `Order ${order.orderCode}: ${expiryCutoff ? 'COD initialization expired' : status}`
        }))
        .sort((a, b) => (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0))
      const failure =
        status === OrderStatus.CANCELLED || status === OrderStatus.FAIL
      const collected = order.codInitExpiresAt && status === OrderStatus.SUCCESS

      if (failure) {
        await this.inventoryAdapter.releaseStock(stockItems, tx)
      } else if (collected) {
        await this.inventoryAdapter.confirmSale(stockItems, tx)
      }
      if (order.codInitExpiresAt && payment && (failure || collected)) {
        const paymentStatus = collected
          ? PaymentStatus.COMPLETED
          : PaymentStatus.FAILED
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: paymentStatus,
            ...(collected ? { paidAt: new Date() } : {})
          }
        })
        await tx.paymentTransaction.create({
          data: { paymentId: payment.id, status: paymentStatus }
        })
      }
      return updated
    })
  }

  private allowedTransitions(order: {
    status: OrderStatus
    codInitExpiresAt: Date | null
    payment: { method: PaymentMethod; status: PaymentStatus } | null
  }): OrderStatus[] {
    const { status, codInitExpiresAt, payment } = order
    if (!codInitExpiresAt) {
      if (!payment || payment.method === PaymentMethod.COD) return []
      if (status === OrderStatus.CANCELLED || status === OrderStatus.SUCCESS)
        return []
      return Object.values(OrderStatus).filter(
        (candidate) => candidate !== status
      )
    }
    const pendingCod =
      payment?.method === PaymentMethod.COD &&
      payment.status === PaymentStatus.PENDING
    switch (status) {
      case OrderStatus.PENDING:
        return pendingCod
          ? [OrderStatus.CONFIRMED, OrderStatus.CANCELLED]
          : [OrderStatus.CANCELLED]
      case OrderStatus.CONFIRMED:
        return pendingCod
          ? [OrderStatus.SHIPPING, OrderStatus.CANCELLED]
          : [OrderStatus.CANCELLED]
      case OrderStatus.SHIPPING:
        return pendingCod
          ? [OrderStatus.SUCCESS, OrderStatus.FAIL]
          : [OrderStatus.FAIL]
      default:
        return []
    }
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
        payment: true,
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
      paymentStatus: OrderMapper.mapPaymentStatus(order),
      codInitialized: order.payment?.method === PaymentMethod.COD,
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

  private toOrderDto(order: Order): OrderDto {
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
      shippingFee: orderMeta?.shippingFee ?? 0,
      shippingMethod: orderMeta?.shippingMethod ?? ShippingMethod.GHN,
      note: orderMeta?.note ?? null,
      status: order.getStatus?.() ?? 'PENDING_PAYMENT',
      paymentStatus: order.getPaymentStatus?.() ?? 'UNPAID',
      codInitialized: orderMeta?.codInitialized ?? false,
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
