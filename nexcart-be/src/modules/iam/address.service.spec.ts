import { BadRequestException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { AddressService } from './address.service'

describe('AddressService', () => {
  it('blocks deleting an address linked to existing orders', async () => {
    const prisma = {
      buyer: {
        findFirst: jest.fn().mockResolvedValue({ id: 'buyer-1' })
      },
      address: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          buyerId: 'buyer-1',
          isDefault: false
        }),
        delete: jest.fn()
      },
      order: {
        count: jest.fn().mockResolvedValue(2)
      }
    } as unknown as PrismaService

    const service = new AddressService(prisma)

    await expect(service.deleteAddress('clerk_1', 10)).rejects.toThrow(
      BadRequestException
    )
  })

  it('rejects modifying another buyer address with ForbiddenException', async () => {
    const prisma = {
      buyer: {
        findFirst: jest.fn().mockResolvedValue({ id: 'buyer-1' })
      },
      address: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          buyerId: 'buyer-other',
          isDefault: false
        })
      }
    } as unknown as PrismaService

    const service = new AddressService(prisma)

    await expect(service.setDefaultAddress('clerk_1', 10)).rejects.toThrow(
      ForbiddenException
    )
  })
})
