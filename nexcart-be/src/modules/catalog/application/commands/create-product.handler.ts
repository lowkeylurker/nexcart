import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { CreateProductCommand } from './create-product.command'
import { Product } from '../../domain/aggregates/product.aggregate'
import { IProductRepository } from '../../domain/ports/i-product.repository'

@Injectable()
@CommandHandler(CreateProductCommand)
export class CreateProductHandler
  implements ICommandHandler<CreateProductCommand, Product>
{
  constructor(
    @Inject('IProductRepository')
    private readonly productRepository: IProductRepository
  ) {}

  async execute(command: CreateProductCommand): Promise<Product> {
    const existingProduct = await this.productRepository.findBySlug(
      command.slug
    )
    if (existingProduct) {
      throw new HttpException(
        'Product with this slug already exists',
        HttpStatus.CONFLICT
      )
    }

    const product = Product.create(
      command.name,
      command.slug,
      command.description,
      command.price,
      command.images,
      command.categoryId,
      command.brandId,
      command.sellerId,
      command.thumbnailUrl,
      command.sku
    )

    for (const variant of command.variants) {
      product.addVariant(
        variant.sku,
        variant.name,
        variant.attributes,
        variant.priceOverride,
        variant.discount,
        variant.imageUrl,
        variant.weight,
        {
          length: variant.length,
          width: variant.width,
          height: variant.height
        }
      )
    }

    const savedProduct = await this.productRepository.save(product)

    return savedProduct
  }
}
