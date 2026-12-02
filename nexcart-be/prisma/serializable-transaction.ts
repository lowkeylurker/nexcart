import { ConflictException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { randomInt } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'

import { PrismaService } from './prisma.service'

export async function serializableTransaction<T>(
  prisma: PrismaService,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  retryUniqueViolation = false
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable
      })
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        (error.code !== 'P2034' &&
          !(retryUniqueViolation && error.code === 'P2002'))
      ) {
        throw error
      }
      if (attempt === 3) {
        throw new ConflictException('Concurrent update. Please retry.')
      }
      await setTimeout(15 * attempt + randomInt(15))
    }
  }
}
