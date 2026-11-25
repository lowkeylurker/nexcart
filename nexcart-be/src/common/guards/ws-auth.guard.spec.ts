import { ExecutionContext, UnauthorizedException } from '@nestjs/common'

import { extractSocketToken, WsAuthGuard } from '~/common/guards/ws-auth.guard'
import { AuthenticatedSocket } from '~/common/interfaces/socket.interface'
import { ClerkIdentityService } from '~/modules/iam/infrastructure/services/clerk-identity.service'

describe('WsAuthGuard', () => {
  const makeClient = (overrides: {
    auth?: Record<string, unknown>
    headers?: Record<string, string>
    query?: Record<string, string>
  }) =>
    ({
      handshake: {
        auth: overrides.auth ?? {},
        headers: overrides.headers ?? {},
        query: overrides.query ?? {}
      },
      data: {}
    }) as unknown as AuthenticatedSocket

  it('extracts token from Socket.IO handshake.auth, authorization header, or query', () => {
    expect(extractSocketToken(makeClient({ auth: { token: 'jwt-1' } }))).toBe(
      'jwt-1'
    )
    expect(
      extractSocketToken(
        makeClient({ headers: { authorization: 'Bearer jwt-2' } })
      )
    ).toBe('jwt-2')
    expect(extractSocketToken(makeClient({ query: { token: 'jwt-3' } }))).toBe(
      'jwt-3'
    )
  })

  it('throws UnauthorizedException when no token is provided', async () => {
    const identity = {
      verifyAndResolveUser: jest.fn()
    } as unknown as ClerkIdentityService
    const guard = new WsAuthGuard(identity)
    const ctx = {
      switchToWs: () => ({ getClient: () => makeClient({}) })
    } as unknown as ExecutionContext

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException)
  })

  it('attaches resolved user onto client.data.user', async () => {
    const identity = {
      verifyAndResolveUser: jest.fn().mockResolvedValue({
        clerkId: 'clerk_1',
        userId: 'user-1',
        sub: 'user-1',
        email: 'a@b.com',
        role: 'BUYER',
        buyerId: 'buyer-1'
      })
    } as unknown as ClerkIdentityService

    const client = makeClient({ auth: { token: 'valid-jwt' } })
    const guard = new WsAuthGuard(identity)
    const ctx = {
      switchToWs: () => ({ getClient: () => client })
    } as unknown as ExecutionContext

    await expect(guard.canActivate(ctx)).resolves.toBe(true)
    expect(client.data.user.sub).toBe('user-1')
  })
})
