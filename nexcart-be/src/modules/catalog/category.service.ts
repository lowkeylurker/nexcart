import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

export interface CategoryDto {
  id: number
  name: string
  slug: string
  description: string | null
  thumbnailUrl: string | null
  isLeaf: boolean
  parentId: number | null
  children?: CategoryDto[]
}

export interface UpsertCategoryInput {
  name: string
  slug: string
  description?: string
  thumbnailUrl?: string
  parentId?: number | null
  isLeaf?: boolean
}

/**
 * Handles category listing, lookup, and admin CRUD operations.
 */
@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(parentId?: number): Promise<CategoryDto[]> {
    return this.prisma.category.findMany({
      where: {
        isDeleted: false,
        parentId: parentId ?? null
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        thumbnailUrl: true,
        isLeaf: true,
        parentId: true,
        children: {
          where: { isDeleted: false },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            thumbnailUrl: true,
            isLeaf: true,
            parentId: true
          }
        }
      },
      orderBy: { name: 'asc' }
    })
  }

  async getCategoryBySlug(slug: string): Promise<CategoryDto> {
    const category = await this.prisma.category.findFirst({
      where: {
        slug,
        isDeleted: false
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        thumbnailUrl: true,
        isLeaf: true,
        parentId: true,
        children: {
          where: { isDeleted: false },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            thumbnailUrl: true,
            isLeaf: true,
            parentId: true
          }
        }
      }
    })

    if (!category) {
      throw new NotFoundException(`Category with slug ${slug} not found`)
    }

    return category
  }

  async createCategory(input: UpsertCategoryInput) {
    const existing = await this.prisma.category.findFirst({
      where: { slug: input.slug }
    })
    if (existing) {
      throw new HttpException(
        'Category slug already exists',
        HttpStatus.CONFLICT
      )
    }

    return this.prisma.category.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        thumbnailUrl: input.thumbnailUrl,
        parentId: input.parentId ?? null,
        isLeaf: input.isLeaf ?? true
      }
    })
  }

  async updateCategory(id: number, input: UpsertCategoryInput) {
    const existing = await this.prisma.category.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Category not found')
    }

    if (input.slug !== existing.slug) {
      const conflict = await this.prisma.category.findFirst({
        where: { slug: input.slug, id: { not: id } }
      })
      if (conflict) {
        throw new HttpException(
          'Category slug already exists',
          HttpStatus.CONFLICT
        )
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        thumbnailUrl: input.thumbnailUrl,
        parentId: input.parentId ?? null,
        isLeaf: input.isLeaf ?? existing.isLeaf
      }
    })
  }

  async deleteCategory(id: number) {
    const existing = await this.prisma.category.findFirst({
      where: { id, isDeleted: false }
    })
    if (!existing) {
      throw new NotFoundException('Category not found')
    }

    await this.prisma.category.update({
      where: { id },
      data: { isDeleted: true }
    })
    return { message: 'Category deleted successfully' }
  }
}
