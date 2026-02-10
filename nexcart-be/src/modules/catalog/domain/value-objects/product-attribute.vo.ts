export class ProductAttribute {
  private constructor(private readonly _attributes: Record<string, string>) {
    this.validate(_attributes)
  }

  static create(attributes: Record<string, string>): ProductAttribute {
    return new ProductAttribute(attributes)
  }

  get attributes(): Record<string, string> {
    return { ...this._attributes }
  }

  private validate(attributes: Record<string, string>): void {
    if (!attributes || Object.keys(attributes).length === 0) {
      throw new Error('Product attributes cannot be empty')
    }

    for (const [key, value] of Object.entries(attributes)) {
      if (!key || typeof key !== 'string') {
        throw new Error('Attribute key must be a non-empty string')
      }
      if (!value || typeof value !== 'string') {
        throw new Error(
          `Attribute value for key "${key}" must be a non-empty string`
        )
      }
    }
  }

  equals(other: ProductAttribute): boolean {
    const thisKeys = Object.keys(this._attributes).sort()
    const otherKeys = Object.keys(other._attributes).sort()

    if (thisKeys.length !== otherKeys.length) {
      return false
    }

    return thisKeys.every(
      (key, index) =>
        key === otherKeys[index] &&
        this._attributes[key] === other._attributes[key]
    )
  }

  toString(): string {
    return Object.entries(this._attributes)
      .map(([key, value]) => `${key}:${value}`)
      .join(', ')
  }
}
