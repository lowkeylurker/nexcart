import { Money } from '../value-objects/money.vo'
import { ProductAttribute } from '../value-objects/product-attribute.vo'

export class ProductVariant {
  constructor(
    private readonly _id: number | null,
    private readonly _productId: number,
    private readonly _sku: string,
    private readonly _name: string,
    private readonly _attributes: ProductAttribute,
    private _priceOverride: Money | null,
    private readonly _discount: number,
    private readonly _imageUrl: string,
    private readonly _weight: number,
    private readonly _dimensions: {
      length: number
      width: number
      height: number
    }
  ) {
    if (!_sku || _sku.trim().length === 0) {
      throw new Error('SKU cannot be empty')
    }
    if (_discount < 0 || _discount > 100) {
      throw new Error('Discount must be between 0 and 100')
    }
    if (_weight <= 0) {
      throw new Error('Weight must be positive')
    }
  }

  static create(
    productId: number,
    sku: string,
    name: string,
    attributes: Record<string, string>,
    priceOverride: number | null,
    discount: number,
    imageUrl: string,
    weight: number,
    dimensions: { length: number; width: number; height: number }
  ): ProductVariant {
    return new ProductVariant(
      null,
      productId,
      sku,
      name,
      ProductAttribute.create(attributes),
      priceOverride ? Money.from(priceOverride) : null,
      discount,
      imageUrl,
      weight,
      dimensions
    )
  }

  static reconstitute(
    id: number,
    productId: number,
    sku: string,
    name: string,
    attributes: Record<string, string>,
    priceOverride: number | null,
    discount: number,
    imageUrl: string,
    weight: number,
    length: number,
    width: number,
    height: number
  ): ProductVariant {
    return new ProductVariant(
      id,
      productId,
      sku,
      name,
      ProductAttribute.create(attributes),
      priceOverride ? Money.from(priceOverride) : null,
      discount,
      imageUrl,
      weight,
      { length, width, height }
    )
  }

  get id(): number | null {
    return this._id
  }

  get productId(): number {
    return this._productId
  }

  get sku(): string {
    return this._sku
  }

  get name(): string {
    return this._name
  }

  get attributes(): ProductAttribute {
    return this._attributes
  }

  get priceOverride(): Money | null {
    return this._priceOverride
  }

  get discount(): number {
    return this._discount
  }

  get imageUrl(): string {
    return this._imageUrl
  }

  get weight(): number {
    return this._weight
  }

  get dimensions() {
    return { ...this._dimensions }
  }

  calculatePrice(basePrice: Money): Money {
    const effectivePrice = this._priceOverride || basePrice
    if (this._discount > 0) {
      return effectivePrice.multiply(1 - this._discount / 100)
    }
    return effectivePrice
  }
}
