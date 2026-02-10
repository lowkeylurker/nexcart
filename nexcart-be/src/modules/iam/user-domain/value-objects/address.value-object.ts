export class Address {
  readonly street: string
  readonly city: string
  readonly postalCode: string
  readonly country?: string
  readonly latitude?: number
  readonly longitude?: number

  private constructor(
    street: string,
    city: string,
    postalCode: string,
    country?: string,
    latitude?: number,
    longitude?: number
  ) {
    this.street = street
    this.city = city
    this.postalCode = postalCode
    this.country = country
    this.latitude = latitude
    this.longitude = longitude
  }

  // ✅ Factory method with validation
  static create(
    street: string,
    city: string,
    postalCode: string,
    country?: string,
    latitude?: number,
    longitude?: number
  ): Address {
    if (!street || street.trim().length === 0) {
      throw new Error('Street is required')
    }
    if (!city || city.trim().length === 0) {
      throw new Error('City is required')
    }
    if (!postalCode || postalCode.trim().length === 0) {
      throw new Error('Postal code is required')
    }

    return new Address(street, city, postalCode, country, latitude, longitude)
  }

  // ✅ Immutable — value objects should not change
  equals(other: Address): boolean {
    return (
      this.street === other.street &&
      this.city === other.city &&
      this.postalCode === other.postalCode &&
      this.country === other.country
    )
  }

  toString(): string {
    return `${this.street}, ${this.city}, ${this.postalCode}, ${this.country}`
  }
}
