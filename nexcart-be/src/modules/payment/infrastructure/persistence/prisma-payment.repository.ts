import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import {
  Payment,
  PaymentStatus,
  PaymentMethod
} from '../../domain/aggregates/payment.aggregate'
import { IPaymentRepository } from '../../domain/repositories/payment.repository.interface'
import { Money } from '../../domain/value-objects/money.vo'

@Injectable()
export class PrismaPaymentRepository implements IPaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(payment: Payment): Promise<Payment> {
    const data = {
      orderId: parseInt(payment.getOrderId()),
      amount: payment.getAmount().getAmount(),
      currency: payment.getAmount().getCurrency(),
      status: payment.getStatus(),
      method: payment.getMethod(),
      updatedAt: payment.getUpdatedAt()
    }

    const persisted = payment.getId()
      ? await this.prisma.payment.update({
          where: { id: parseInt(payment.getId()) },
          data
        })
      : await this.prisma.payment.create({
          data
        })

    return this.mapToDomain(persisted)
  }

  async findById(id: string): Promise<Payment | null> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: parseInt(id) }
    })

    return payment ? this.mapToDomain(payment) : null
  }

  async findByOrderId(orderId: string): Promise<Payment | null> {
    const payment = await this.prisma.payment.findFirst({
      where: { orderId: parseInt(orderId) },
      orderBy: { createdAt: 'desc' }
    })

    return payment ? this.mapToDomain(payment) : null
  }

  async findByGatewayTransactionId(
    transactionId: string
  ): Promise<Payment | null> {
    const transaction = await this.prisma.paymentTransaction.findFirst({
      where: { gatewayTransactionId: transactionId },
      include: { payment: true }
    })

    return transaction ? this.mapToDomain(transaction.payment) : null
  }

  private mapToDomain(raw: any): Payment {
    const money = Money.create(parseFloat(raw.amount), raw.currency)
    const status = PaymentStatus[raw.status as keyof typeof PaymentStatus]
    const method = PaymentMethod[raw.method as keyof typeof PaymentMethod]

    return new Payment(
      raw.id.toString(),
      raw.orderId.toString(),
      '', // userId not in legacy schema
      money,
      status,
      method,
      raw.createdAt,
      raw.updatedAt
    )
  }
}
