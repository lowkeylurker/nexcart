import { Category } from '../entities/category.entity'

export interface ICategoryRepository {
  findById(id: number): Promise<Category | null>
  findBySlug(slug: string): Promise<Category | null>
  findAll(): Promise<Category[]>
  findRootCategories(): Promise<Category[]>
  findByParentId(parentId: number): Promise<Category[]>
}
