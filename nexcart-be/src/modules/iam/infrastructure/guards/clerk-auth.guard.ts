import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import { createClerkClient } from '@clerk/clerk-sdk-node'

export const IS_PUBLIC_KEY = 'isPublic'

@Injectable()
export class ClerkAuthGuard implements CanActivate {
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
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    const token = this.extractTokenFromHeader(request)

    if (!token) {
      throw new UnauthorizedException('No token provided')
    }

    try {
      // Verify the JWT token using Clerk's verifyToken
      const payload = await this.clerkClient.verifyToken(token)

      if (!payload || !payload.sub) {
        throw new UnauthorizedException('Invalid token')
      }

      // Get user details from Clerk using the subject (user ID)
      const user = await this.clerkClient.users.getUser(payload.sub)

      // Attach user info to request
      request.user = {
        clerkId: user.id,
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

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? []
    return type === 'Bearer' ? token : undefined
  }
}
