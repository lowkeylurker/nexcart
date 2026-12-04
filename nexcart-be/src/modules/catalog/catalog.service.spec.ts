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

  describe('listProducts', () => {
    it('finds stocked products before pagination when inStock is enabled', async () => {
      const base = {
        name: 'Vợt cầu lông',
        thumbnailUrl: '',
        rating: 0,
        sold: 0,
        categoryId: 1,
        brandId: 1,
        category: { name: 'Vợt' },
        brand: { name: 'Yonex' },
        createdAt: new Date()
      }
      const newerReferences = Array.from({ length: 20 }, (_, index) => ({
        ...base,
        id: index + 2,
        sku: `REF-${index}`,
        slug: `ref-${index}`,
        productVariants: []
      }))
      const stocked = {
        ...base,
        id: 1,
        sku: 'STOCKED',
        slug: 'stocked',
        productVariants: [
          {
            id: 1,
            sku: 'STOCKED-V',
            name: '4U',
            price: 400000,
            discount: 0,
            shopProductVariants: []
          }
        ]
      }
      const findMany = jest
        .fn()
        .mockResolvedValue([...newerReferences, stocked])
      const service = new CatalogService({
        product: { findMany },
        inventoryItem: {
          findMany: jest
            .fn()
            .mockResolvedValue([{ sku: 'STOCKED-V', quantity: 3, reserved: 1 }])
        }
      } as unknown as PrismaService)

      const result = await service.listProducts({
        categoryId: 1,
        inStock: true,
        limit: 1
      })

      expect(result.total).toBe(1)
      expect(result.products.map(({ sku, stock }) => ({ sku, stock }))).toEqual(
        [{ sku: 'STOCKED', stock: 2 }]
      )
      const [query] = findMany.mock.calls[0] as [{ take?: number }]
      expect(query.take).toBeUndefined()
    })

    it('filters by effective price range, sorting, and returns categories and brands', async () => {
      const findSpecifications = jest
        .fn()
        .mockResolvedValue([
          { productId: 2, field: 'Điểm cân bằng', content: '295 mm' }
        ])
      const prisma = {
        product: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 1,
              sku: 'P1',
              name: 'Astrox 100ZZ',
              slug: 'astrox-100zz',
              thumbnailUrl: 'p1.jpg',
              rating: 5,
              sold: 10,
              categoryId: 1,
              brandId: 1,
              createdAt: new Date(),
              category: { name: 'Vợt cầu lông' },
              brand: { name: 'Yonex' },
              productVariants: [
                {
                  id: 11,
                  sku: 'P1-4U',
                  name: '4U',
                  price: 4000000,
                  discount: 0,
                  shopProductVariants: []
                }
              ]
            },
            {
              id: 2,
              sku: 'P2',
              name: 'Halbertec 8000',
              slug: 'halbertec-8000',
              thumbnailUrl: 'p2.jpg',
              rating: 4,
              sold: 25,
              categoryId: 1,
              brandId: 2,
              createdAt: new Date(),
              category: { name: 'Vợt cầu lông' },
              brand: { name: 'Li-Ning' },
              productVariants: [
                {
                  id: 22,
                  sku: 'P2-4U',
                  name: '4U',
                  price: 2500000,
                  discount: 10,
                  shopProductVariants: []
                }
              ]
            }
          ]),
          count: jest.fn().mockResolvedValue(2)
        },
        category: {
          findMany: jest
            .fn()
            .mockResolvedValue([
              { id: 1, name: 'Vợt cầu lông', slug: 'vot-cau-long' }
            ])
        },
        brand: {
          findMany: jest
            .fn()
            .mockResolvedValue([{ id: 1, name: 'Yonex', slug: 'yonex' }])
        },
        inventoryItem: {
          findMany: jest.fn().mockResolvedValue([])
        },
        productSpecification: {
          findMany: findSpecifications
        }
      } as unknown as PrismaService

      const service = new CatalogService(prisma)
      const res = await service.listProducts({
        minPrice: 2000000,
        maxPrice: 3000000,
        sort: 'price_asc'
      })

      expect(res.total).toBe(1)
      expect(res.products).toHaveLength(1)
      expect(res.products[0].sku).toBe('P2')
      expect(res.products[0].price).toBe(2250000)
      expect(res.categories).toHaveLength(1)
      expect(res.brands).toHaveLength(1)
      expect(res.products[0]).not.toHaveProperty('specifications')
      expect(findSpecifications).not.toHaveBeenCalled()

      const withSpecs = await service.listProducts({
        includeSpecifications: true
      })
      expect(
        withSpecs.products.map((product) => product.specifications)
      ).toEqual([[], [{ field: 'Điểm cân bằng', content: '295 mm' }]])
      expect(findSpecifications).toHaveBeenCalledTimes(1)

      findSpecifications.mockClear()
      const filteredPage = await service.listProducts({
        includeSpecifications: true,
        page: 1,
        limit: 1,
        minPrice: 2000000,
        maxPrice: 3000000,
        sort: 'price_asc'
      })
      expect(filteredPage.products[0].id).toBe(2)
      expect(findSpecifications).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { productId: { in: [2] } }
        })
      )

      findSpecifications.mockClear()
      const emptyPage = await service.listProducts({
        includeSpecifications: true,
        page: 2,
        limit: 1,
        maxPrice: 3000000
      })
      expect(emptyPage.products).toEqual([])
      expect(findSpecifications).not.toHaveBeenCalled()
    })
  })
})
