import { createClerkClient } from '@clerk/clerk-sdk-node'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Role } from '@prisma/client'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { IUserRepository } from '~/modules/iam/user-infrastructure/ports/user-repository.port'

@Injectable()
export class ClerkIdentityService {
  private clerkClient: ReturnType<typeof createClerkClient>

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
      const fallbackRole =
        (clerkUser.publicMetadata?.role as Role | undefined) ?? Role.BUYER
      const primaryEmail = clerkUser.emailAddresses[0]?.emailAddress
      const email = primaryEmail || `buyer-${clerkUser.id}@nexcart.local`
      const fullName =
        [clerkUser.firstName, clerkUser.lastName]
          .filter((part): part is string => Boolean(part))
          .join(' ')
          .trim() ||
        email.split('@')[0] ||
        'NexCart Buyer'

      let authContext = await this.userRepository.findAuthContextByClerkId(
        clerkUser.id
      )

      if (
        !authContext ||
        (authContext.role === Role.BUYER && !authContext.buyerId)
      ) {
        authContext = await this.userRepository.ensureBuyerAccount({
          clerkId: clerkUser.id,
          email,
          name: fullName,
          avatar: clerkUser.imageUrl ?? null,
          role: authContext?.role ?? fallbackRole
        })
      }

      return {
        clerkId: clerkUser.id,
        userId: authContext.userId,
        sub: authContext.userId,
        email,
        firstName: clerkUser.firstName ?? undefined,
        lastName: clerkUser.lastName ?? undefined,
        avatar: clerkUser.imageUrl ?? undefined,
        role: authContext.role,
        buyerId: authContext.buyerId
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error
      }
      throw new UnauthorizedException('Invalid or expired token')
    }
  }
}
