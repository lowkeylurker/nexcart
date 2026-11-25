import { UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Role } from '@prisma/client'

import { ClerkIdentityService } from './clerk-identity.service'

import { IUserRepository } from '~/modules/iam/user-infrastructure/ports/user-repository.port'

describe('ClerkIdentityService', () => {
  it('lazily provisions User (Role.BUYER) + Buyer when clerkId has no DB record', async () => {
    const configService = {
      get: jest.fn().mockReturnValue('sk_test_dummy')
    } as unknown as ConfigService

    const ensureBuyerAccount = jest.fn().mockResolvedValue({
      userId: 'user-new-1',
      role: Role.BUYER,
      buyerId: 'buyer-new-1'
    })

    const userRepository = {
      findAuthContextByClerkId: jest.fn().mockResolvedValue(null),
      ensureBuyerAccount
    } as unknown as IUserRepository

    const service = new ClerkIdentityService(configService, userRepository)
    ;(service as unknown as { clerkClient: unknown }).clerkClient = {
      verifyToken: jest.fn().mockResolvedValue({ sub: 'clerk_new_1' }),
      users: {
        getUser: jest.fn().mockResolvedValue({
          id: 'clerk_new_1',
          firstName: 'Minh',
          lastName: 'Nguyen',
          imageUrl: 'https://img.example/avatar.png',
          emailAddresses: [{ emailAddress: 'minh@example.com' }],
          publicMetadata: {}
        })
      }
    }

    const result = await service.verifyAndResolveUser('valid-jwt')

    expect(ensureBuyerAccount).toHaveBeenCalledWith({
      clerkId: 'clerk_new_1',
      email: 'minh@example.com',
      name: 'Minh Nguyen',
      avatar: 'https://img.example/avatar.png',
      role: Role.BUYER
    })
    expect(result).toEqual({
      clerkId: 'clerk_new_1',
      userId: 'user-new-1',
      sub: 'user-new-1',
      email: 'minh@example.com',
      firstName: 'Minh',
      lastName: 'Nguyen',
      avatar: 'https://img.example/avatar.png',
      role: Role.BUYER,
      buyerId: 'buyer-new-1'
    })
  })

  it('provisions missing Buyer profile even when User already exists as BUYER without buyerId', async () => {
    const configService = {
      get: jest.fn().mockReturnValue('sk_test_dummy')
    } as unknown as ConfigService

    const ensureBuyerAccount = jest.fn().mockResolvedValue({
      userId: 'user-1',
      role: Role.BUYER,
      buyerId: 'buyer-1'
    })

    const userRepository = {
      findAuthContextByClerkId: jest.fn().mockResolvedValue({
        userId: 'user-1',
        role: Role.BUYER,
        buyerId: null
      }),
      ensureBuyerAccount
    } as unknown as IUserRepository

    const service = new ClerkIdentityService(configService, userRepository)
    ;(service as unknown as { clerkClient: unknown }).clerkClient = {
      verifyToken: jest.fn().mockResolvedValue({ sub: 'clerk_1' }),
      users: {
        getUser: jest.fn().mockResolvedValue({
          id: 'clerk_1',
          firstName: null,
          lastName: null,
          imageUrl: null,
          emailAddresses: [{ emailAddress: 'buyer@example.com' }],
          publicMetadata: {}
        })
      }
    }

    const result = await service.verifyAndResolveUser('valid-jwt')
    expect(ensureBuyerAccount).toHaveBeenCalledTimes(1)
    expect(result.buyerId).toBe('buyer-1')
  })

  it('throws UnauthorizedException when Clerk token lacks sub', async () => {
    const configService = {
      get: jest.fn().mockReturnValue('sk_test_dummy')
    } as unknown as ConfigService
    const userRepository = {} as unknown as IUserRepository

    const service = new ClerkIdentityService(configService, userRepository)
    ;(service as unknown as { clerkClient: unknown }).clerkClient = {
      verifyToken: jest.fn().mockResolvedValue({})
    }

    await expect(service.verifyAndResolveUser('bad-token')).rejects.toThrow(
      UnauthorizedException
    )
  })
})
