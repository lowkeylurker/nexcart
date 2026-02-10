/**
 * Address Value Object
 *
 * Represents a physical address in the system.
 * This value object supports two construction patterns:
 * 1. Legacy pattern: (street, city, postalCode) - for backward compatibility
 * 2. Full pattern: (AddressProps) - for complete address with Vietnamese admin divisions
 */

import { AddressLabel } from '@prisma/client'

export interface AddressProps {
  label?: AddressLabel
  address: string
  street?: string
  city?: string
  postalCode?: string
  provinceId?: number
  districtId?: number
  wardCode?: string
}

export class Address {
  public readonly street: string
  public readonly city: string
  public readonly postalCode: string
  public readonly label?: AddressLabel
  public readonly provinceId?: number
  public readonly districtId?: number
  public readonly wardCode?: string

  private constructor(props: AddressProps) {
    this.street = props.street || props.address
    this.city = props.city || ''
    this.postalCode = props.postalCode || props.wardCode || ''
    this.label = props.label
    this.provinceId = props.provinceId
    this.districtId = props.districtId
    this.wardCode = props.wardCode
  }

  /**
   * Create address with legacy pattern (street, city, postalCode)
   */
  static create(street: string, city: string, postalCode: string): Address
  /**
   * Create address with full props
   */
  static create(props: AddressProps): Address
  static create(
    streetOrProps: string | AddressProps,
    city?: string,
    postalCode?: string
  ): Address {
    if (typeof streetOrProps === 'string') {
      // Legacy pattern
      if (!streetOrProps || streetOrProps.trim() === '') {
        throw new Error('Street address cannot be empty')
      }
      return new Address({
        street: streetOrProps,
        address: streetOrProps,
        city: city || '',
        postalCode: postalCode || ''
      })
    }

    // Full props pattern
    const props = streetOrProps
    if (!props.address && !props.street) {
      throw new Error('Address cannot be empty')
    }
    return new Address(props)
  }

  static reconstitute(props: AddressProps): Address {
    return new Address(props)
  }

  get address(): string {
    return this.street
  }

  equals(other: Address): boolean {
    return (
      this.street === other.street &&
      this.city === other.city &&
      this.postalCode === other.postalCode
    )
  }

  toJSON(): AddressProps {
    return {
      address: this.street,
      street: this.street,
      city: this.city,
      postalCode: this.postalCode,
      label: this.label,
      provinceId: this.provinceId,
      districtId: this.districtId,
      wardCode: this.wardCode
    }
  }
}
