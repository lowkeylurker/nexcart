import { ExecutionContext, ForbiddenException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Role } from '@prisma/client'

import { RolesGuard } from '~/common/guards/roles.guard'

describe('RolesGuard', () => {
  const createContext = (user?: any): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user })
      })
    }) as unknown as ExecutionContext

  it('looks up user by clerkId and rejects mismatched role with ForbiddenException', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.SELLER, Role.ADMIN])
    } as unknown as Reflector
    const findByClerkId = jest.fn().mockResolvedValue({
      getRole: () => ({ getValue: () => Role.BUYER })
    })
    const userRepo = { findByClerkId } as any

    const guard = new RolesGuard(reflector, userRepo)

    await expect(
      guard.canActivate(createContext({ clerkId: 'clerk_1' }))
    ).rejects.toThrow(ForbiddenException)
    expect(findByClerkId).toHaveBeenCalledWith('clerk_1')
  })

  it('allows access when database role matches required roles', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.SELLER, Role.ADMIN])
    } as unknown as Reflector
    const findByClerkId = jest.fn().mockResolvedValue({
      getRole: () => ({ getValue: () => Role.SELLER })
    })
    const userRepo = { findByClerkId } as any

    const guard = new RolesGuard(reflector, userRepo)

    await expect(
      guard.canActivate(createContext({ clerkId: 'clerk_1' }))
    ).resolves.toBe(true)
  })
})
