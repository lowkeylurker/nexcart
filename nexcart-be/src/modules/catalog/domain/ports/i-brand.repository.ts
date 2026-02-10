import { Brand } from '../entities/brand.entity'

export interface IBrandRepository {
  findById(id: number): Promise<Brand | null>
  findBySlug(slug: string): Promise<Brand | null>
  findAll(): Promise<Brand[]>
}
