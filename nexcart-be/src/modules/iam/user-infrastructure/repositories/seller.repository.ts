import { Injectable } from '@nestjs/common'
import { Seller as PrismaSeller } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { ISellerRepository } from '../ports/seller-repository.port'

import { Seller } from '~/modules/iam/user-domain/aggregates/seller.aggregate'

@Injectable()
export class SellerRepository implements ISellerRepository {
  constructor(private prisma: PrismaService) {}

  async save(seller: Seller): Promise<Seller> {
    const existingId = seller.getId()
    const persisted = await this.prisma.seller.upsert({
      where: { id: existingId || '' },
      update: {
        name: seller.getSellerId() // Using sellerId as name for now
      },
      create: {
        userId: seller.getUserId(),
        name: seller.getSellerId()
      }
    })

    return this.mapToDomain(persisted)
  }

  async findById(id: string): Promise<Seller | null> {
    const persisted = await this.prisma.seller.findUnique({
      where: { id }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findByUserId(userId: string): Promise<Seller | null> {
    const persisted = await this.prisma.seller.findFirst({
      where: { userId }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  async findBySellerId(sellerId: string): Promise<Seller | null> {
    // sellerId maps to the id field in schema
    const persisted = await this.prisma.seller.findUnique({
      where: { id: sellerId }
    })

    if (!persisted) return null

    return this.mapToDomain(persisted)
  }

  private mapToDomain(raw: PrismaSeller): Seller {
    return new Seller(
      raw.id,
      raw.userId,
      raw.id, // sellerId is the same as id
      raw.foundedDate,
      raw.foundedDate
    )
  }
}
