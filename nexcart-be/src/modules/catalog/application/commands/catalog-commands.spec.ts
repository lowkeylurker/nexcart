import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  NotFoundException
} from '@nestjs/common'
import { Role } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CreateProductCommand } from './create-product.command'
import { CreateProductHandler } from './create-product.handler'
import { PublishProductCommand } from './publish-product.command'
import { PublishProductHandler } from './publish-product.handler'

describe('Catalog command handlers', () => {
  describe('CreateProductHandler', () => {
    function makeCreateCommand(overrides: Partial<CreateProductCommand> = {}) {
      return new CreateProductCommand(
        overrides.name ?? 'Yonex Astrox 100ZZ',
        overrides.slug ?? 'yonex-astrox-100zz',
        overrides.description ?? 'Pro badminton racket',
        overrides.price ?? 4650000,
        overrides.images ?? ['img1.jpg'],
        overrides.categoryId ?? 1,
        overrides.brandId ?? 1,
        overrides.thumbnailUrl ?? 'thumb.jpg',
        overrides.sku ?? 'YNX-100ZZ',
        overrides.variants ?? [
          {
            sku: 'YNX-100ZZ-4U',
            name: '4U-G5',
            attributes: { weight: '4U' },
            priceOverride: null,
            discount: 10,
            imageUrl: 'v1.jpg',
            weight: 83,
            length: 68,
            width: 24,
            height: 4
          }
        ]
      )
    }

    it('rejects duplicate variant SKUs in payload with 400 BadRequestException', async () => {
      const prisma = {
        product: { findFirst: jest.fn().mockResolvedValue(null) },
        productVariant: { findFirst: jest.fn() }
      } as unknown as PrismaService

      const handler = new CreateProductHandler(prisma)
      const baseVariant = makeCreateCommand().variants[0]

      await expect(
        handler.execute(
          makeCreateCommand({ variants: [baseVariant, baseVariant] })
        )
      ).rejects.toThrow(BadRequestException)
    })

    it('rejects existing variant SKU in database with 409 Conflict', async () => {
      const prisma = {
        product: { findFirst: jest.fn().mockResolvedValue(null) },
        productVariant: {
          findFirst: jest.fn().mockResolvedValue({ sku: 'YNX-100ZZ-4U' })
        }
      } as unknown as PrismaService

      const handler = new CreateProductHandler(prisma)

      await expect(handler.execute(makeCreateCommand())).rejects.toThrow(
        HttpException
      )
    })

    it('persists product directly with variant price defaulting to command.price', async () => {
      const createMock = jest.fn().mockResolvedValue({ id: 42 })
      const prisma = {
        product: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: createMock
        },
        productVariant: {
          findFirst: jest.fn().mockResolvedValue(null)
        }
      } as unknown as PrismaService

      const handler = new CreateProductHandler(prisma)
      const created: unknown = await handler.execute(makeCreateCommand())

      expect(created).toEqual({ id: 42 })
      const callArg = (
        createMock.mock.calls[0] as [
          {
            data: {
              rating: number
              sold: number
              productVariants: {
                create: Array<{ sku: string; price: number }>
              }
            }
          }
        ]
      )[0]
      expect(callArg.data.rating).toBe(0)
      expect(callArg.data.sold).toBe(0)
      expect(callArg.data.productVariants.create[0]).toMatchObject({
        sku: 'YNX-100ZZ-4U',
        price: 4650000
      })
    })
  })

  describe('PublishProductHandler', () => {
    it('throws 404 when product is missing', async () => {
      const prisma = {
        product: { findFirst: jest.fn().mockResolvedValue(null) }
      } as unknown as PrismaService

      const handler = new PublishProductHandler(prisma)

      await expect(
        handler.execute(new PublishProductCommand(1, Role.ADMIN))
      ).rejects.toThrow(NotFoundException)
    })

    it('rejects non-ADMIN role with 403 ForbiddenException', async () => {
      const prisma = {
        product: { findFirst: jest.fn() }
      } as unknown as PrismaService

      const handler = new PublishProductHandler(prisma)

      await expect(
        handler.execute(new PublishProductCommand(1, Role.BUYER))
      ).rejects.toThrow(ForbiddenException)
    })

    it('rejects publishing product with zero variants with 400 BadRequestException', async () => {
      const prisma = {
        product: {
          findFirst: jest.fn().mockResolvedValue({
            id: 1,
            productVariants: []
          })
        }
      } as unknown as PrismaService

      const handler = new PublishProductHandler(prisma)

      await expect(
        handler.execute(new PublishProductCommand(1, Role.ADMIN))
      ).rejects.toThrow(BadRequestException)
    })

    it('allows ADMIN to publish product with variants without mutating variants', async () => {
      const prisma = {
        product: {
          findFirst: jest.fn().mockResolvedValue({
            id: 1,
            productVariants: [{ id: 9, sku: 'SKU-9' }]
          })
        }
      } as unknown as PrismaService

      const handler = new PublishProductHandler(prisma)
      const result = await handler.execute(
        new PublishProductCommand(1, Role.ADMIN)
      )

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
          published: true
        })
      )
    })
  })
})
