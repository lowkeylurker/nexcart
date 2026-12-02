import { type Prisma } from '@prisma/client'

import { Payment } from '../aggregates/payment.aggregate'

export interface IPaymentRepository {
  save(payment: Payment, tx?: Prisma.TransactionClient): Promise<Payment>
  findById(id: string): Promise<Payment | null>
  findByOrderId(orderId: string): Promise<Payment | null>
  findByGatewayTransactionId(transactionId: string): Promise<Payment | null>
}
