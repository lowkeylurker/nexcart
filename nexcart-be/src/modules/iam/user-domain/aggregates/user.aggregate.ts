import { UserCreatedEvent } from '../domain-events/user-created.event'
import { Email } from '../value-objects/email.value-object'
import { UserRole } from '../value-objects/user-role.value-object'

export class User {
  private id: string
  private clerkId: string
  private email: Email
  private password: string
  private name: string
  private avatar: string | null
  private phone: string | null
  private role: UserRole
  private createdAt: Date
  private updatedAt: Date
  private domainEvents: UserCreatedEvent[] = []

  constructor(
    id: string,
    email: Email,
    password: string,
    name: string,
    avatar: string | null,
    role: UserRole,
    createdAt: Date,
    updatedAt: Date,
    clerkId?: string,
    phone: string | null = null
  ) {
    this.id = id
    this.clerkId = clerkId ?? id
    this.email = email
    this.password = password
    this.name = name
    this.avatar = avatar
    this.phone = phone
    this.role = role
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }

  // ✅ Factory method with domain logic
  static create(
    email: Email,
    password: string,
    name: string,
    role: UserRole
  ): User {
    const user = new User(
      '', // ID will be set by the repository
      email,
      password,
      name,
      null,
      role,
      new Date(),
      new Date()
    )
    user.addDomainEvent(new UserCreatedEvent(user.id, email.getValue()))
    return user
  }

  // ✅ Factory method for Clerk users
  static createFromClerk(
    clerkId: string,
    email: Email,
    name: string,
    avatar: string | null | undefined,
    role: UserRole
  ): User {
    const user = new User(
      '', // ID will be set by the repository
      email,
      '', // No password for Clerk users
      name,
      avatar ?? null,
      role,
      new Date(),
      new Date(),
      clerkId
    )
    user.addDomainEvent(new UserCreatedEvent(clerkId, email.getValue()))
    return user
  }

  // ✅ Update profile with validation
  updateProfile(
    name: string,
    avatar: string | null,
    phone?: string | null
  ): void {
    this.name = name
    if (avatar) {
      this.avatar = avatar
    }
    if (phone !== undefined) {
      this.phone = phone
    }
    this.updatedAt = new Date()
  }

  // Getters
  getId(): string {
    return this.id
  }

  getClerkId(): string {
    return this.clerkId
  }

  getEmail(): Email {
    return this.email
  }

  getPassword(): string {
    return this.password
  }

  getName(): string {
    return this.name
  }

  getAvatar(): string | null {
    return this.avatar
  }

  getPhone(): string | null {
    return this.phone
  }

  getRole(): UserRole {
    return this.role
  }

  getCreatedAt(): Date {
    return this.createdAt
  }

  getUpdatedAt(): Date {
    return this.updatedAt
  }

  // Domain events
  private addDomainEvent(event: UserCreatedEvent): void {
    this.domainEvents.push(event)
  }

  getDomainEvents(): UserCreatedEvent[] {
    return this.domainEvents
  }

  clearDomainEvents(): void {
    this.domainEvents = []
  }
}
