import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common'

import { AuthenticatedSocket } from '../interfaces/socket.interface'

import { ClerkIdentityService } from '~/modules/iam/infrastructure/services/clerk-identity.service'

/**
 * WebSocket authentication guard using Clerk.
 * Extracts token from the authorization header or query parameter in the handshake.
 */
export function extractSocketToken(
  client: AuthenticatedSocket
): string | undefined {
  const authPayload = client.handshake.auth as { token?: unknown } | undefined
  if (typeof authPayload?.token === 'string' && authPayload.token.trim()) {
    return authPayload.token.replace(/^Bearer\s+/i, '').trim()
  }

  const authHeader = client.handshake.headers.authorization
  if (authHeader) {
    const [type, token] = authHeader.split(' ')
    if (type === 'Bearer' && token) {
      return token
    }
  }

  const queryToken = client.handshake.query?.token
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.replace(/^Bearer\s+/i, '').trim()
  }

  return undefined
}

export async function authenticateSocketClient(
  clerkIdentityService: ClerkIdentityService,
  client: AuthenticatedSocket
): Promise<boolean> {
  const token = extractSocketToken(client)
  if (!token) {
    throw new UnauthorizedException('No token provided')
  }

  const resolved = await clerkIdentityService.verifyAndResolveUser(token)
  if (!resolved.userId) {
    throw new UnauthorizedException('User profile not synchronized')
  }

  client.data.user = {
    ...resolved,
    sub: resolved.userId
  }
  return true
}

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private readonly clerkIdentityService: ClerkIdentityService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: AuthenticatedSocket = context.switchToWs().getClient()
    return authenticateSocketClient(this.clerkIdentityService, client)
  }
}
