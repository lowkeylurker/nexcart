import { ExecutionContext, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'

describe('ClerkAuthGuard', () => {
  const createContext = (authorization?: string): ExecutionContext => {
    const request: any = { headers: authorization ? { authorization } : {} }
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => request
      })
    } as unknown as ExecutionContext
  }

  it('rejects non-public routes without a Bearer token', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false)
    } as unknown as Reflector
    const identityService = { verifyAndResolveUser: jest.fn() } as any

    const guard = new ClerkAuthGuard(reflector, identityService)
    await expect(guard.canActivate(createContext())).rejects.toThrow(
      UnauthorizedException
    )
  })

  it('allows @Public() routes even when an optional token fails verification', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(true)
    } as unknown as Reflector
    const identityService = {
      verifyAndResolveUser: jest
        .fn()
        .mockRejectedValue(new UnauthorizedException('Expired'))
    } as any

    const ctx = createContext('Bearer stale-token')
    const guard = new ClerkAuthGuard(reflector, identityService)
    await expect(guard.canActivate(ctx)).resolves.toBe(true)
    expect(ctx.switchToHttp().getRequest().user).toBeUndefined()
  })

  it('hydrates request.user on valid token', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false)
    } as unknown as Reflector
    const resolved = {
      clerkId: 'clerk_1',
      userId: 'user-uuid',
      sub: 'user-uuid',
      email: 'a@b.com',
      role: 'BUYER',
      buyerId: 'buyer-uuid',
      sellerId: null
    }
    const identityService = {
      verifyAndResolveUser: jest.fn().mockResolvedValue(resolved)
    } as any

    const ctx = createContext('Bearer valid-token')
    const guard = new ClerkAuthGuard(reflector, identityService)
    await expect(guard.canActivate(ctx)).resolves.toBe(true)
    expect(ctx.switchToHttp().getRequest().user).toEqual(resolved)
  })
})
