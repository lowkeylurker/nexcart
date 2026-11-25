import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  NotFoundException
} from '@nestjs/common'
import { Role } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CatalogService, CreateProductInput } from './catalog.service'

describe('CatalogService', () => {
  describe('createProduct', () => {
    function makeCreateInput(
      overrides: Partial<CreateProductInput> = {}
    ): CreateProductInput {
      return {
        name: overrides.name ?? 'Yonex Astrox 100ZZ',
        slug: overrides.slug ?? 'yonex-astrox-100zz',
        description: overrides.description ?? 'Pro badminton racket',
        price: overrides.price ?? 4650000,
        images: overrides.images ?? ['img1.jpg'],
        categoryId: overrides.categoryId ?? 1,
        brandId: overrides.brandId ?? 1,
        thumbnailUrl: overrides.thumbnailUrl ?? 'thumb.jpg',
        sku: overrides.sku ?? 'YNX-100ZZ',
        variants: overrides.variants ?? [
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
      }
    }

    it('rejects duplicate variant SKUs in payload with 400 BadRequestException', async () => {
      const prisma = {
        product: { findFirst: jest.fn().mockResolvedValue(null) },
        productVariant: { findFirst: jest.fn() }
      } as unknown as PrismaService

      const service = new CatalogService(prisma)
      const baseVariant = makeCreateInput().variants[0]

      await expect(
        service.createProduct(
          makeCreateInput({ variants: [baseVariant, baseVariant] })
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

      const service = new CatalogService(prisma)

      await expect(service.createProduct(makeCreateInput())).rejects.toThrow(
        HttpException
      )
    })

    it('persists product directly with variant price defaulting to input.price', async () => {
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

      const service = new CatalogService(prisma)
      const created: unknown = await service.createProduct(makeCreateInput())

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

  describe('publishProduct', () => {
    it('throws 404 when product is missing', async () => {
      const prisma = {
        product: { findFirst: jest.fn().mockResolvedValue(null) }
      } as unknown as PrismaService

      const service = new CatalogService(prisma)

      await expect(service.publishProduct(1, Role.ADMIN)).rejects.toThrow(
        NotFoundException
      )
    })

    it('rejects non-ADMIN role with 403 ForbiddenException', async () => {
      const prisma = {
        product: { findFirst: jest.fn() }
      } as unknown as PrismaService

      const service = new CatalogService(prisma)

      await expect(service.publishProduct(1, Role.BUYER)).rejects.toThrow(
        ForbiddenException
      )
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

      const service = new CatalogService(prisma)

      await expect(service.publishProduct(1, Role.ADMIN)).rejects.toThrow(
        BadRequestException
      )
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

      const service = new CatalogService(prisma)
      const result = await service.publishProduct(1, Role.ADMIN)

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
          published: true
        })
      )
    })
  })

  describe('getProductDetails', () => {
    it('hydrates variant stock from inventory items (quantity - reserved)', async () => {
      const prisma = {
        product: {
          findFirst: jest.fn().mockResolvedValue({
            id: 1,
            name: 'Yonex Astrox 100ZZ',
            slug: 'yonex-astrox-100zz',
            description: 'Pro racket',
            thumbnailUrl: 'thumb.jpg',
            sku: 'YNX-100ZZ',
            rating: 5,
            sold: 10,
            category: { id: 1, name: 'Vot', slug: 'vot' },
            brand: { id: 1, name: 'Yonex', slug: 'yonex' },
            specifications: [],
            productVariants: [
              {
                id: 11,
                sku: 'YNX-100ZZ-4U',
                name: '4U',
                price: 4500000,
                discount: 10,
                imageUrl: 'v1.jpg',
                weight: 83,
                length: 68,
                width: 24,
                height: 4,
                shopProductVariants: [{ stockQuantity: 2 }]
              },
              {
                id: 12,
                sku: 'YNX-100ZZ-3U',
                name: '3U',
                price: 4600000,
                discount: 0,
                imageUrl: 'v2.jpg',
                weight: 88,
                length: 68,
                width: 24,
                height: 4,
                shopProductVariants: [{ stockQuantity: 5 }]
              }
            ]
          })
        },
        inventoryItem: {
          findMany: jest
            .fn()
            .mockResolvedValue([
              { sku: 'YNX-100ZZ-4U', quantity: 10, reserved: 3 }
            ])
        }
      } as unknown as PrismaService

      const service = new CatalogService(prisma)
      const details = await service.getProductDetails(
        undefined,
        'yonex-astrox-100zz'
      )

      expect(details.variants[0].stock).toBe(7)
      expect(details.variants[1].stock).toBe(5)
    })
  })
})
