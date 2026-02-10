import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createClerkClient } from '@clerk/clerk-sdk-node'

import { JwtPayload } from '../interfaces/jwt-payload.interface'
import { AuthenticatedSocket } from '../interfaces/socket.interface'

/**
 * WebSocket authentication guard using Clerk.
 * Extracts token from the authorization header in the WebSocket handshake.
 */
@Injectable()
export class WsAuthGuard implements CanActivate {
  private clerkClient

  constructor(private configService: ConfigService) {
    this.clerkClient = createClerkClient({
      secretKey: this.configService.get<string>('CLERK_SECRET_KEY')
    })
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: AuthenticatedSocket = context.switchToWs().getClient()

    try {
      // Extract token from authorization header or query param
      const token = this.extractToken(client)

      if (!token) {
        throw new UnauthorizedException('No token provided')
      }

      const payload = await this.clerkClient.verifyToken(token)

      if (!payload || !payload.sub) {
        throw new UnauthorizedException('Invalid token')
      }

      const user = await this.clerkClient.users.getUser(payload.sub)

      client.data.user = {
        sub: user.id,
        clerkId: user.id,
        email: user.emailAddresses[0]?.emailAddress,
        role: (user.publicMetadata?.role as string) || 'BUYER'
      } as JwtPayload

      return true
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token')
    }
  }

  private extractToken(client: AuthenticatedSocket): string | undefined {
    // Try authorization header first
    const authHeader = client.handshake.headers.authorization
    if (authHeader) {
      const [type, token] = authHeader.split(' ')
      if (type === 'Bearer' && token) {
        return token
      }
    }

    // Fallback to query parameter
    const queryToken = client.handshake.query?.token
    if (typeof queryToken === 'string') {
      return queryToken
    }

    return undefined
  }
}
