import { Role } from '@prisma/client'

import { User } from '~/modules/iam/user-domain/aggregates/user.aggregate'
import { Email } from '~/modules/iam/user-domain/value-objects/email.value-object'
import { UserRole } from '~/modules/iam/user-domain/value-objects/user-role.value-object'
import { UserRepository } from '~/modules/iam/user-infrastructure/repositories/user.repository'

describe('UserRepository', () => {
  it('upserts by clerkId with non-empty clerkId for new Clerk users', async () => {
    const now = new Date()
    const upsert = jest.fn().mockResolvedValue({
      id: 'user-uuid-1',
      clerkId: 'clerk_123',
      email: 'alice@example.com',
      name: 'Alice',
      avatar: 'https://img.example/a.png',
      role: Role.BUYER,
      notificationPreferences: null,
      phone: null,
      isDeleted: false,
      createdAt: now,
      updatedAt: now
    })
    const update = jest.fn()
    const prisma = { user: { upsert, update } } as any

    const repo = new UserRepository(prisma)
    const domainUser = User.createFromClerk(
      'clerk_123',
      Email.create('alice@example.com'),
      'Alice',
      'https://img.example/a.png',
      UserRole.create(Role.BUYER)
    )

    const saved = await repo.save(domainUser)

    expect(update).not.toHaveBeenCalled()
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clerkId: 'clerk_123' },
        create: expect.objectContaining({
          clerkId: 'clerk_123',
          email: 'alice@example.com'
        })
      })
    )
    expect(saved.getId()).toBe('user-uuid-1')
    expect(saved.getClerkId()).toBe('clerk_123')
  })

  it('updates by internal id when user already has an id', async () => {
    const now = new Date()
    const update = jest.fn().mockResolvedValue({
      id: 'user-uuid-1',
      clerkId: 'clerk_123',
      email: 'alice@example.com',
      name: 'Alice Updated',
      avatar: null,
      role: Role.BUYER,
      notificationPreferences: null,
      phone: null,
      isDeleted: false,
      createdAt: now,
      updatedAt: now
    })
    const upsert = jest.fn()
    const prisma = { user: { upsert, update } } as any

    const repo = new UserRepository(prisma)
    const existing = new User(
      'user-uuid-1',
      Email.create('alice@example.com'),
      '',
      'Alice Updated',
      null,
      UserRole.create(Role.BUYER),
      now,
      now,
      'clerk_123'
    )

    const saved = await repo.save(existing)

    expect(upsert).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-uuid-1' }
      })
    )
    expect(saved.getName()).toBe('Alice Updated')
  })
})
