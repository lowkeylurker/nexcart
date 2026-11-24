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
@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private readonly clerkIdentityService: ClerkIdentityService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: AuthenticatedSocket = context.switchToWs().getClient()
    const token = this.extractToken(client)

    if (!token) {
      throw new UnauthorizedException('No token provided')
    }

    const resolved = await this.clerkIdentityService.verifyAndResolveUser(token)
    if (!resolved.userId) {
      throw new UnauthorizedException('User profile not synchronized')
    }

    client.data.user = {
      ...resolved,
      sub: resolved.userId
    }
    return true
  }

  private extractToken(client: AuthenticatedSocket): string | undefined {
    const authHeader = client.handshake.headers.authorization
    if (authHeader) {
      const [type, token] = authHeader.split(' ')
      if (type === 'Bearer' && token) {
        return token
      }
    }

    const queryToken = client.handshake.query?.token
    if (typeof queryToken === 'string') {
      return queryToken
    }

    return undefined
  }
}
