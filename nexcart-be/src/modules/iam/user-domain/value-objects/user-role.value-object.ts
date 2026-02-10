import { Role } from '@prisma/client'

export class UserRole {
  private readonly value: Role

  private constructor(role: Role) {
    this.value = role
  }

  static create(role: Role): UserRole {
    if (!Object.values(Role).includes(role)) {
      throw new Error(`Invalid role: ${role}`)
    }
    return new UserRole(role)
  }

  getValue(): Role {
    return this.value
  }

  isSeller(): boolean {
    return this.value === Role.SELLER
  }

  isBuyer(): boolean {
    return this.value === Role.BUYER
  }
}
