import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { ChatDomainService } from './chat-domain.service'

describe('ChatDomainService', () => {
  it('batches unread counts in a single groupBy query instead of N+1 queries', async () => {
    const groupByMock = jest
      .fn()
      .mockResolvedValue([{ conversationId: 'conv-1', _count: { _all: 3 } }])

    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          role: 'BUYER',
          buyer: { id: 'buyer-1' }
        })
      },
      conversation: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'conv-1' }, { id: 'conv-2' }]),
        count: jest.fn().mockResolvedValue(2)
      },
      message: {
        groupBy: groupByMock
      }
    } as unknown as PrismaService

    const service = new ChatDomainService(prisma)
    const result = await service.listUserConversations('user-1', 1, 20)

    expect(groupByMock).toHaveBeenCalledTimes(1)
    expect(result.conversations).toEqual([
      { id: 'conv-1', unreadCount: 3 },
      { id: 'conv-2', unreadCount: 0 }
    ])
  })

  it('rejects non-buyer on initiateConversation with ForbiddenException', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          role: 'BUYER',
          buyer: null
        })
      }
    } as unknown as PrismaService

    const service = new ChatDomainService(prisma)

    await expect(service.initiateConversation('user-1', 5)).rejects.toThrow(
      ForbiddenException
    )
  })

  it('throws NotFoundException when shop does not exist on initiateConversation', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          role: 'BUYER',
          buyer: { id: 'buyer-1' }
        })
      },
      shop: {
        findUnique: jest.fn().mockResolvedValue(null)
      }
    } as unknown as PrismaService

    const service = new ChatDomainService(prisma)

    await expect(service.initiateConversation('user-1', 999)).rejects.toThrow(
      NotFoundException
    )
  })
})
