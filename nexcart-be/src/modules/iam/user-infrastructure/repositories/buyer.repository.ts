import { Injectable } from '@nestjs/common'
import { Buyer as PrismaBuyer } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { IBuyerRepository } from '../ports/buyer-repository.port'

import { Buyer } from '~/modules/iam/user-domain/aggregates/buyer.aggregate'

@Injectable()
export class BuyerRepository implements IBuyerRepository {
  constructor(private prisma: PrismaService) {}

  async save(buyer: Buyer): Promise<Buyer> {
    const existingId = buyer.getId()
    const persisted = await this.prisma.buyer.upsert({
      where: { id: existingId || '' },
      update: {
        name: buyer.getPhone() // Note: Buyer model has name, not phone in schema
      },
      create: {
        userId: buyer.getUserId(),
        name: buyer.getPhone()
      }
    })

    return this.mapToDomain(persisted)
  }

  async findById(id: string): Promise<Buyer | null> {
    const persisted = await this.prisma.buyer.findUnique({
      where: { id }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findByUserId(userId: string): Promise<Buyer | null> {
    const persisted = await this.prisma.buyer.findFirst({
      where: { userId }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  private mapToDomain(raw: PrismaBuyer): Buyer {
    return new Buyer(
      raw.id,
      raw.userId,
      raw.name,
      raw.dateOfBirth ?? new Date(),
      raw.dateOfBirth ?? new Date()
    )
  }
}
