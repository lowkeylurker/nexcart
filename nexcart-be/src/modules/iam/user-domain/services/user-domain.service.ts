import { Injectable } from '@nestjs/common'
import { Role } from '@prisma/client'

import { User } from '../aggregates/user.aggregate'
import { InvalidEmailException } from '../exceptions/invalid-email.exception'
import { Email } from '../value-objects/email.value-object'
import { UserRole } from '../value-objects/user-role.value-object'

@Injectable()
export class UserDomainService {
  // ✅ Pure domain logic: create user aggregate
  createUser(email: string, password: string, name: string, role: Role): User {
    try {
      const emailVo = Email.create(email)
      const roleVo = UserRole.create(role)
      return User.create(emailVo, password, name, roleVo)
    } catch (error) {
      if (error.message.includes('Invalid email')) {
        throw new InvalidEmailException(email)
      }
      throw error
    }
  }

  // ✅ Pure domain logic: validate user role
  validateUserRole(role: Role, expectedRole: Role): boolean {
    return role === expectedRole
  }

  // ✅ Pure domain logic: check if user can update profile
  canUpdateProfile(user: User, name: string): boolean {
    return !!user && !!name
  }

  // ✅ Pure domain logic: validate profile update
  validateProfileUpdate(name?: string, avatar?: string): boolean {
    if (name && name.trim().length === 0) {
      throw new Error('Name cannot be empty')
    }
    return true
  }
}
