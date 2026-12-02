import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface BrandDto {
  id: number
  name: string
  slug: string
}

export interface UpsertBrandInput {
  name: string
  slug: string
}

/**
 * Handles brand listing and admin CRUD operations.
 */
@Injectable()
export class BrandService {
  constructor(private readonly prisma: PrismaService) {}

  async listBrands(categoryId?: number): Promise<BrandDto[]> {
    return this.prisma.brand.findMany({
      where: {
        isDeleted: false,
        ...(categoryId !== undefined && {
          products: { some: { categoryId, isDeleted: false } }
        })
      },
      select: {
        id: true,
        name: true,
        slug: true
      },
      orderBy: { name: 'asc' }
    })
  }

  async createBrand(input: UpsertBrandInput) {
    const existing = await this.prisma.brand.findFirst({
      where: { slug: input.slug }
    })
    if (existing) {
      throw new HttpException('Brand slug already exists', HttpStatus.CONFLICT)
    }

    return this.prisma.brand.create({
      data: { name: input.name, slug: input.slug }
    })
  }

  async updateBrand(id: number, input: UpsertBrandInput) {
    const existing = await this.prisma.brand.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Brand not found')
    }

    if (input.slug !== existing.slug) {
      const conflict = await this.prisma.brand.findFirst({
        where: { slug: input.slug, id: { not: id } }
      })
      if (conflict) {
        throw new HttpException(
          'Brand slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    return this.prisma.brand.update({
      where: { id },
      data: { name: input.name, slug: input.slug }
    })
  }

  async deleteBrand(id: number) {
    const existing = await this.prisma.brand.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Brand not found')
    }

    await this.prisma.brand.update({
      where: { id },
      data: { isDeleted: true }
    })
    return { message: 'Brand deleted successfully' }
  }
}
