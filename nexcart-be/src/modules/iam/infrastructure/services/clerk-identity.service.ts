import { createClerkClient } from '@clerk/clerk-sdk-node'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Role } from '@prisma/client'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { IUserRepository } from '~/modules/iam/user-infrastructure/ports/user-repository.port'

@Injectable()
export class ClerkIdentityService {
  private readonly clerkClient

  constructor(
    private readonly configService: ConfigService,
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository
  ) {
    this.clerkClient = createClerkClient({
      secretKey: this.configService.get<string>('CLERK_SECRET_KEY')
    })
  }

  /**
   * Verifies a Clerk JWT and hydrates the matching internal user/buyer/seller context.
   */
  async verifyAndResolveUser(token: string): Promise<AuthenticatedUser> {
    try {
      const payload = await this.clerkClient.verifyToken(token)

      if (!payload || !payload.sub) {
        throw new UnauthorizedException('Invalid token')
      }

      const clerkUser = await this.clerkClient.users.getUser(payload.sub)
      const authContext = await this.userRepository.findAuthContextByClerkId(
        clerkUser.id
      )

      const fallbackRole =
        (clerkUser.publicMetadata?.role as Role) || Role.BUYER

      return {
        clerkId: clerkUser.id,
        userId: authContext?.userId ?? null,
        sub: authContext?.userId ?? null,
        email: clerkUser.emailAddresses[0]?.emailAddress ?? '',
        firstName: clerkUser.firstName ?? undefined,
        lastName: clerkUser.lastName ?? undefined,
        avatar: clerkUser.imageUrl ?? undefined,
        role: authContext?.role ?? fallbackRole,
        buyerId: authContext?.buyerId ?? null,
        sellerId: authContext?.sellerId ?? null
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error
      }
      throw new UnauthorizedException('Invalid or expired token')
    }
  }
}
