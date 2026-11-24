import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import {
  Payment,
  PaymentMethod,
  PaymentStatus
} from '../../domain/aggregates/payment.aggregate'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'
import { Money } from '../../domain/value-objects/money.vo'

const PAYMENT_INCLUDE = {
  order: {
    select: {
      buyer: {
        select: {
          userId: true
        }
      }
    }
  }
} as const

@Injectable()
export class PrismaPaymentRepository implements IPaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(payment: Payment): Promise<Payment> {
    const data = {
      orderId: parseInt(payment.getOrderId(), 10),
      amount: payment.getAmount().getAmount(),
      currency: payment.getAmount().getCurrency(),
      status: payment.getStatus(),
      method: payment.getMethod(),
      transactionId: payment.getTransactionId(),
      paidAt: payment.getPaidAt(),
      updatedAt: payment.getUpdatedAt()
    }

    const persisted = payment.getId()
      ? await this.prisma.payment.update({
          where: { id: parseInt(payment.getId(), 10) },
          data,
          include: PAYMENT_INCLUDE
        })
      : await this.prisma.payment.create({
          data,
          include: PAYMENT_INCLUDE
        })

    return this.mapToDomain(persisted)
  }

  async findById(id: string): Promise<Payment | null> {
    const numericId = parseInt(id, 10)
    if (isNaN(numericId)) return null

    const payment = await this.prisma.payment.findUnique({
      where: { id: numericId },
      include: PAYMENT_INCLUDE
    })

    return payment ? this.mapToDomain(payment) : null
  }

  async findByOrderId(orderId: string): Promise<Payment | null> {
    const numericOrderId = parseInt(orderId, 10)
    if (isNaN(numericOrderId)) return null

    const payment = await this.prisma.payment.findFirst({
      where: { orderId: numericOrderId },
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: 'desc' }
    })

    return payment ? this.mapToDomain(payment) : null
  }

  async findByGatewayTransactionId(
    transactionId: string
  ): Promise<Payment | null> {
    const transaction = await this.prisma.paymentTransaction.findFirst({
      where: { gatewayTransactionId: transactionId },
      include: {
        payment: {
          include: PAYMENT_INCLUDE
        }
      }
    })

    return transaction ? this.mapToDomain(transaction.payment) : null
  }

  private mapToDomain(raw: any): Payment {
    const money = Money.create(parseFloat(raw.amount), raw.currency)
    const status = PaymentStatus[raw.status as keyof typeof PaymentStatus]
    const method = PaymentMethod[raw.method as keyof typeof PaymentMethod]
    const userId = raw.order?.buyer?.userId ?? ''

    return new Payment(
      raw.id.toString(),
      raw.orderId.toString(),
      userId,
      money,
      status,
      method,
      raw.createdAt,
      raw.updatedAt,
      raw.transactionId ?? null,
      raw.paidAt ?? null
    )
  }
}
