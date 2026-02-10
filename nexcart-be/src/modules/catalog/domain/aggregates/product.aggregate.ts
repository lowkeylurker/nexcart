import { ProductVariant } from '../entities/product-variant.entity'
import { Money } from '../value-objects/money.vo'

export enum ProductStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export class Product {
  constructor(
    private readonly _id: number | null,
    private _name: string,
    private readonly _slug: string,
    private _description: string,
    private _price: Money,
    private _images: string[],
    private _status: ProductStatus,
    private readonly _categoryId: number,
    private readonly _brandId: number,
    private readonly _sellerId: string,
    private readonly _variants: ProductVariant[],
    private readonly _thumbnailUrl: string,
    private readonly _sku: string,
    private _rating: number = 0,
    private _sold: number = 0
  ) {
    if (!_name || _name.trim().length === 0) {
      throw new Error('Product name cannot be empty')
    }
    if (!_slug || _slug.trim().length === 0) {
      throw new Error('Product slug cannot be empty')
    }
    if (_images.length === 0) {
      throw new Error('Product must have at least one image')
    }
  }

  static create(
    name: string,
    slug: string,
    description: string,
    price: number,
    images: string[],
    categoryId: number,
    brandId: number,
    sellerId: string,
    thumbnailUrl: string,
    sku: string
  ): Product {
    return new Product(
      null,
      name,
      slug,
      description,
      Money.from(price),
      images,
      ProductStatus.DRAFT,
      categoryId,
      brandId,
      sellerId,
      [],
      thumbnailUrl,
      sku
    )
  }

  static reconstitute(
    id: number,
    name: string,
    slug: string,
    description: string,
    price: number,
    images: string[],
    status: ProductStatus,
    categoryId: number,
    brandId: number,
    sellerId: string,
    variants: ProductVariant[],
    thumbnailUrl: string,
    sku: string,
    rating: number,
    sold: number
  ): Product {
    return new Product(
      id,
      name,
      slug,
      description,
      Money.from(price),
      images,
      status,
      categoryId,
      brandId,
      sellerId,
      variants,
      thumbnailUrl,
      sku,
      rating,
      sold
    )
  }

  get id(): number | null {
    return this._id
  }

  get name(): string {
    return this._name
  }

  get slug(): string {
    return this._slug
  }

  get description(): string {
    return this._description
  }

  get price(): Money {
    return this._price
  }

  get images(): string[] {
    return [...this._images]
  }

  get status(): ProductStatus {
    return this._status
  }

  get categoryId(): number {
    return this._categoryId
  }

  get brandId(): number {
    return this._brandId
  }

  get sellerId(): string {
    return this._sellerId
  }

  get variants(): ProductVariant[] {
    return [...this._variants]
  }

  get thumbnailUrl(): string {
    return this._thumbnailUrl
  }

  get sku(): string {
    return this._sku
  }

  get rating(): number {
    return this._rating
  }

  get sold(): number {
    return this._sold
  }

  publish(): void {
    if (this._status === ProductStatus.PUBLISHED) {
      throw new Error('Product is already published')
    }
    if (this._variants.length === 0) {
      throw new Error('Cannot publish product without variants')
    }
    this._status = ProductStatus.PUBLISHED
  }

  archive(): void {
    if (this._status === ProductStatus.ARCHIVED) {
      throw new Error('Product is already archived')
    }
    this._status = ProductStatus.ARCHIVED
  }

  draft(): void {
    this._status = ProductStatus.DRAFT
  }

  updatePrice(newPrice: number): void {
    if (newPrice < 0) {
      throw new Error('Price cannot be negative')
    }
    this._price = Money.from(newPrice)
  }

  updateDetails(name: string, description: string): void {
    if (!name || name.trim().length === 0) {
      throw new Error('Product name cannot be empty')
    }
    this._name = name
    this._description = description
  }

  addVariant(
    sku: string,
    name: string,
    attributes: Record<string, string>,
    priceOverride: number | null,
    discount: number,
    imageUrl: string,
    weight: number,
    dimensions: { length: number; width: number; height: number }
  ): void {
    if (this._variants.some((v) => v.sku === sku)) {
      throw new Error(`Variant with SKU ${sku} already exists`)
    }

    const variant = ProductVariant.create(
      this._id || 0,
      sku,
      name,
      attributes,
      priceOverride,
      discount,
      imageUrl,
      weight,
      dimensions
    )

    this._variants.push(variant)
  }

  isDraft(): boolean {
    return this._status === ProductStatus.DRAFT
  }

  isPublished(): boolean {
    return this._status === ProductStatus.PUBLISHED
  }

  isArchived(): boolean {
    return this._status === ProductStatus.ARCHIVED
  }
}
