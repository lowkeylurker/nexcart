import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'
import { OrderStatus, Prisma, Role as PrismaRole } from '@prisma/client'
import { IsEnum } from 'class-validator'
import { PrismaService } from 'prisma/prisma.service'

import { PlaceOrderCommand } from './application/commands/place-order.command'
import { PlaceOrderDto } from './application/dtos/sales.dto'
import { GetOrderQuery } from './application/queries/get-order.query'
import { ListUserOrdersQuery } from './application/queries/list-user-orders.query'
import { IInventoryServiceAdapter } from './domain/ports/i-inventory-service.adapter'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireClerkId } from '~/common/utils/auth-context.util'

class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus
}

@Controller('orders')
export class OrderController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly prisma: PrismaService,
    @Inject('IInventoryServiceAdapter')
    private readonly inventoryAdapter: IInventoryServiceAdapter
  ) {}

  @Post('place')
  async placeOrder(
    @Body() dto: PlaceOrderDto,
    @User() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    const command = new PlaceOrderCommand(
      requireClerkId(user),
      dto.cartId,
      idempotencyKey || dto.idempotencyKey,
      dto.buyerAddressId,
      dto.shippingMethod,
      dto.shippingFee,
      dto.note
    )

    return this.commandBus.execute(command)
  }

  @Get('admin/stats')
  @Roles(Role.ADMIN)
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
        where: { isDeleted: false, role: PrismaRole.BUYER }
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

  @Get('admin')
  @Roles(Role.ADMIN)
  async listAdminOrders(
    @Query('status') status?: OrderStatus,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const pageNum = Math.max(1, parseInt(page || '1', 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit || '20', 10) || 20))
    const where: Prisma.OrderWhereInput = { isDeleted: false }

    if (status && Object.values(OrderStatus).includes(status)) {
      where.status = status
    }

    if (search?.trim()) {
      const q = search.trim()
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
                include: { product: { select: { id: true, name: true, slug: true } } }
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

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  async updateOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto
  ) {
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
      data: { status: dto.status }
    })

    if (
      dto.status === OrderStatus.CANCELLED ||
      dto.status === OrderStatus.FAIL
    ) {
      await this.inventoryAdapter.releaseStock(
        existing.orderItems.map((item) => ({
          sku: item.productVariant.sku,
          amount: item.quantity,
          reason: `Admin marked order ${existing.orderCode} as ${dto.status}`
        }))
      )
    }

    return updated
  }

  @Get('user/me')
  async getMyOrders(@User() user: AuthenticatedUser) {
    const query = new ListUserOrdersQuery(requireClerkId(user))
    return this.queryBus.execute(query)
  }

  @Get(':orderNumber')
  async getOrder(
    @Param('orderNumber') orderNumber: string,
    @User() user: AuthenticatedUser
  ) {
    const query = new GetOrderQuery(
      undefined,
      orderNumber,
      user.buyerId,
      user.role
    )
    return this.queryBus.execute(query)
  }
}
