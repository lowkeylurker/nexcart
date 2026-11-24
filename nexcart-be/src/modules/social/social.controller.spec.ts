import { CommandBus, QueryBus } from '@nestjs/cqrs'
import { Role } from '@prisma/client'

import { SocialController } from './social.controller'

import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { StorageService } from '~/common/providers/storage.service'

describe('SocialController', () => {
  it('forwards internal user.userId (not clerkId) on getVideoFeed and getComments', async () => {
    const executeMock = jest.fn().mockResolvedValue({ items: [] })
    const queryBus = {
      execute: executeMock
    } as unknown as QueryBus
    const controller = new SocialController(
      {} as CommandBus,
      queryBus,
      {} as StorageService
    )

    const user: AuthenticatedUser = {
      clerkId: 'clerk_123',
      userId: 'internal-uuid-456',
      sub: 'internal-uuid-456',
      email: 'u@example.com',
      role: Role.BUYER
    }

    await controller.getVideoFeed({ limit: 10, sortBy: 'newest' }, user)
    await controller.getComments('vid-1', { targetType: 'VIDEO' }, user)

    expect(executeMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ userId: 'internal-uuid-456' })
    )
    expect(executeMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ userId: 'internal-uuid-456' })
    )
  })

  it('forwards null when request has no synced userId', async () => {
    const executeMock = jest.fn().mockResolvedValue({ items: [] })
    const queryBus = {
      execute: executeMock
    } as unknown as QueryBus
    const controller = new SocialController(
      {} as CommandBus,
      queryBus,
      {} as StorageService
    )

    await controller.getVideoFeed({ limit: 10, sortBy: 'newest' }, undefined)

    expect(executeMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null })
    )
  })
})
