import { createClerkClient } from '@clerk/clerk-sdk-node'
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'

import { IS_PUBLIC_KEY } from '~/common/decorators/public-route.decorator'
import { CustomRequest } from '~/types/custom-request'

/**
 * @deprecated Use ClerkAuthGuard from ~/modules/iam/infrastructure/guards/clerk-auth.guard instead.
 * This guard is kept for backward compatibility but delegates to Clerk authentication.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private clerkClient

  constructor(
    private reflector: Reflector,
    private configService: ConfigService
  ) {
    this.clerkClient = createClerkClient({
      secretKey: this.configService.get<string>('CLERK_SECRET_KEY')
    })
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest<CustomRequest>()
    const token = this.extractTokenFromHeader(request)

    if (!token) {
      throw new UnauthorizedException('No token provided')
    }

    try {
      const payload = await this.clerkClient.verifyToken(token)

      if (!payload || !payload.sub) {
        throw new UnauthorizedException('Invalid token')
      }

      const user = await this.clerkClient.users.getUser(payload.sub)

      request.user = {
        clerkId: user.id,
        sub: user.id,
        email: user.emailAddresses[0]?.emailAddress,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.imageUrl,
        role: (user.publicMetadata?.role as string) || 'BUYER'
      }

      return true
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token')
    }
  }

  private extractTokenFromHeader(request: CustomRequest): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? []
    return type === 'Bearer' ? token : undefined
  }
}
