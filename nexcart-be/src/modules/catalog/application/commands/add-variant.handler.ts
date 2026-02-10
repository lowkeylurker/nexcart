import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { AddVariantCommand } from './add-variant.command'
import { Product } from '../../domain/aggregates/product.aggregate'
import { IProductRepository } from '../../domain/ports/i-product.repository'

@Injectable()
@CommandHandler(AddVariantCommand)
export class AddVariantHandler
  implements ICommandHandler<AddVariantCommand, Product>
{
  constructor(
    @Inject('IProductRepository')
    private readonly productRepository: IProductRepository
  ) {}

  async execute(command: AddVariantCommand): Promise<Product> {
    const product = await this.productRepository.findById(command.productId)
    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND)
    }

    product.addVariant(
      command.sku,
      command.name,
      command.attributes,
      command.priceOverride,
      command.discount,
      command.imageUrl,
      command.weight,
      {
        length: command.length,
        width: command.width,
        height: command.height
      }
    )

    const updatedProduct = await this.productRepository.save(product)

    return updatedProduct
  }
}
