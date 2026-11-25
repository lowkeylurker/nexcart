import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable
} from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { StockTransactionType } from '@prisma/client'
import { PrismaService } from 'prisma/prisma.service'

import { CreateProductCommand } from './create-product.command'

@Injectable()
@CommandHandler(CreateProductCommand)
export class CreateProductHandler
  implements ICommandHandler<CreateProductCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateProductCommand) {
    const existingProduct = await this.prisma.product.findFirst({
      where: { slug: command.slug },
      select: { id: true }
    })

    if (existingProduct) {
      throw new HttpException(
        'Product with this slug already exists',
        HttpStatus.CONFLICT
      )
    }

    const seenSkus = new Set<string>()
    for (const variant of command.variants) {
      if (!variant.sku || variant.sku.trim().length === 0) {
        throw new BadRequestException('SKU cannot be empty')
      }
      if (seenSkus.has(variant.sku)) {
        throw new BadRequestException(
          `Duplicate variant SKU '${variant.sku}' in request`
        )
      }
      seenSkus.add(variant.sku)

      if (variant.discount < 0 || variant.discount > 100) {
        throw new BadRequestException('Discount must be between 0 and 100')
      }
      if (variant.weight <= 0) {
        throw new BadRequestException('Weight must be positive')
      }
    }

    const variantSkus = Array.from(seenSkus)
    if (variantSkus.length > 0) {
      const existingVariant = await this.prisma.productVariant.findFirst({
        where: { sku: { in: variantSkus } },
        select: { sku: true }
      })

      if (existingVariant) {
        throw new HttpException(
          `Variant SKU '${existingVariant.sku}' already exists`,
          HttpStatus.CONFLICT
        )
      }
    }

    const defaultShop = this.prisma.shop
      ? await this.prisma.shop.findFirst({
          where: { isDeleted: false },
          orderBy: { id: 'asc' },
          select: { id: true }
        })
      : null

    const product = await this.prisma.product.create({
      data: {
        name: command.name,
        slug: command.slug,
        description: command.description,
        thumbnailUrl: command.thumbnailUrl,
        sku: command.sku,
        categoryId: command.categoryId,
        brandId: command.brandId,
        rating: 0,
        sold: 0,
        productVariants: {
          create: command.variants.map((variant) => ({
            sku: variant.sku,
            name: variant.name,
            price: variant.priceOverride ?? command.price,
            discount: variant.discount,
            imageUrl: variant.imageUrl,
            weight: variant.weight,
            length: variant.length,
            width: variant.width,
            height: variant.height,
            ...(defaultShop
              ? {
                  shopProductVariants: {
                    create: {
                      shopId: defaultShop.id,
                      stockQuantity: variant.initialStock ?? 0
                    }
                  }
                }
              : {})
          }))
        }
      },
      include: {
        productVariants: true
      }
    })

    if (this.prisma.inventoryItem && product.productVariants?.length) {
      for (const variant of command.variants) {
        const qty = Math.max(0, variant.initialStock ?? 0)
        const inv = await this.prisma.inventoryItem.upsert({
          where: { sku: variant.sku },
          update: {},
          create: {
            productId: String(product.id),
            sku: variant.sku,
            quantity: qty,
            reserved: 0
          }
        })
        if (qty > 0 && this.prisma.stockTransaction) {
          await this.prisma.stockTransaction.create({
            data: {
              inventoryItemId: inv.id,
              type: StockTransactionType.INBOUND,
              delta: qty,
              reason: 'Initial stock on product creation'
            }
          })
        }
      }
    }

    return product
  }
}
