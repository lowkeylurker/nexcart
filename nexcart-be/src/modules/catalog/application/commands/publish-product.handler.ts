import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'

import { PublishProductCommand } from './publish-product.command'
import { Product } from '../../domain/aggregates/product.aggregate'
import { IProductRepository } from '../../domain/ports/i-product.repository'

@Injectable()
@CommandHandler(PublishProductCommand)
export class PublishProductHandler
  implements ICommandHandler<PublishProductCommand, Product>
{
  constructor(
    @Inject('IProductRepository')
    private readonly productRepository: IProductRepository
  ) {}

  async execute(command: PublishProductCommand): Promise<Product> {
    const product = await this.productRepository.findById(command.productId)
    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND)
    }

    product.publish()

    const updatedProduct = await this.productRepository.save(product)

    return updatedProduct
  }
}
