import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { IS_PUBLIC_KEY } from '../decorators/public.decorator'
import { ClerkIdentityService } from '../services/clerk-identity.service'

import { CustomRequest } from '~/types/custom-request'

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly clerkIdentityService: ClerkIdentityService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    const request = context.switchToHttp().getRequest<CustomRequest>()
    const token = this.extractTokenFromHeader(request)

    if (isPublic) {
      if (!token) {
        return true
      }
      try {
        request.user =
          await this.clerkIdentityService.verifyAndResolveUser(token)
      } catch {
        request.user = undefined
      }
      return true
    }

    if (!token) {
      throw new UnauthorizedException('No token provided')
    }

    request.user = await this.clerkIdentityService.verifyAndResolveUser(token)
    return true
  }

  private extractTokenFromHeader(request: CustomRequest): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? []
    return type === 'Bearer' ? token : undefined
  }
}
