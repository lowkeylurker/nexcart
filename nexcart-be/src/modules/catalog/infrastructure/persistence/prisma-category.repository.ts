import { Injectable } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { Category } from '../../domain/entities/category.entity'
import { ICategoryRepository } from '../../domain/ports/i-category.repository'

@Injectable()
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Category | null> {
    const category = await this.prisma.category.findFirst({
      where: {
        id,
        isDeleted: false
      }
    })

    if (!category) {
      return null
    }

    return new Category(
      category.id,
      category.name,
      category.slug,
      category.description,
      category.parentId,
      category.isLeaf,
      category.thumbnailUrl
    )
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const category = await this.prisma.category.findFirst({
      where: {
        slug,
        isDeleted: false
      }
    })

    if (!category) {
      return null
    }

    return new Category(
      category.id,
      category.name,
      category.slug,
      category.description,
      category.parentId,
      category.isLeaf,
      category.thumbnailUrl
    )
  }

  async findAll(): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        isDeleted: false
      },
      orderBy: {
        name: 'asc'
      }
    })

    return categories.map(
      (c) =>
        new Category(
          c.id,
          c.name,
          c.slug,
          c.description,
          c.parentId,
          c.isLeaf,
          c.thumbnailUrl
        )
    )
  }

  async findRootCategories(): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        parentId: null,
        isDeleted: false
      },
      orderBy: {
        name: 'asc'
      }
    })

    return categories.map(
      (c) =>
        new Category(
          c.id,
          c.name,
          c.slug,
          c.description,
          c.parentId,
          c.isLeaf,
          c.thumbnailUrl
        )
    )
  }

  async findByParentId(parentId: number): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        parentId,
        isDeleted: false
      },
      orderBy: {
        name: 'asc'
      }
    })

    return categories.map(
      (c) =>
        new Category(
          c.id,
          c.name,
          c.slug,
          c.description,
          c.parentId,
          c.isLeaf,
          c.thumbnailUrl
        )
    )
  }
}
