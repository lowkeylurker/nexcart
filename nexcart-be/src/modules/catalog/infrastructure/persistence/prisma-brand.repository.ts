import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { Brand } from '../../domain/entities/brand.entity'
import { IBrandRepository } from '../../domain/ports/i-brand.repository'

@Injectable()
export class PrismaBrandRepository implements IBrandRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Brand | null> {
    const brand = await this.prisma.brand.findFirst({
      where: {
        id,
        isDeleted: false
      }
    })

    if (!brand) {
      return null
    }

    return new Brand(
      brand.id,
      brand.name,
      brand.slug
    )
  }

  async findBySlug(slug: string): Promise<Brand | null> {
    const brand = await this.prisma.brand.findFirst({
      where: {
        slug,
        isDeleted: false
      }
    })

    if (!brand) {
      return null
    }

    return new Brand(
      brand.id,
      brand.name,
      brand.slug
    )
  }

  async findAll(): Promise<Brand[]> {
    const brands = await this.prisma.brand.findMany({
      where: {
        isDeleted: false
      },
      orderBy: {
        name: 'asc'
      }
    })

    return brands.map(
      (b) => new Brand(b.id, b.name, b.slug)
    )
  }
}
