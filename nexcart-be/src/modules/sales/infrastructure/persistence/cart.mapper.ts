import { BadRequestException, Injectable } from '@nestjs/common'
import {
  Cart as PrismaCart,
  CartItem as PrismaCartItem,
  Product,
  ProductVariant
} from '@prisma/client'

import { Cart, CartStatus } from '../../domain/aggregates/cart.aggregate'
import { CartItem } from '../../domain/entities/cart-item.entity'

type PrismaCartItemWithVariant = PrismaCartItem & {
  productVariant: ProductVariant & { product: Product }
}

type PrismaCartWithItems = PrismaCart & {
  buyer?: { user?: { clerkId: string } | null } | null
  cartItems?: PrismaCartItemWithVariant[]
}

@Injectable()
export class CartMapper {
  static toDomain(prismaCart: PrismaCartWithItems): Cart {
    const ownerClerkId = prismaCart.buyer?.user?.clerkId ?? prismaCart.buyerId

    const cart = new Cart(
      prismaCart.id.toString(),
      ownerClerkId,
      null,
      'ACTIVE' as CartStatus,
      prismaCart.createdAt,
      prismaCart.updatedAt
    )

    if (prismaCart.cartItems) {
      const items = prismaCart.cartItems.map(
        (item) =>
          new CartItem(
            item.id.toString(),
            item.productVariant.productId.toString(),
            item.productVariant.sku,
            item.quantity,
            prismaCart.createdAt
          )
      )
      cart.setItems(items)
    }

    return cart
  }

  static toPersistence(
    cart: Cart,
    variantIdBySku: Map<string, number>
  ): {
    cartId: number
    items: Array<{
      productVariantId: number
      quantity: number
    }>
  } {
    const cartId = parseInt(cart.getId(), 10)

    return {
      cartId: isNaN(cartId) ? 0 : cartId,
      items: cart.getItems().map((item) => {
        const variantId = variantIdBySku.get(item.getSku())
        if (!variantId) {
          throw new BadRequestException(
            `Product variant not found for SKU: ${item.getSku()}`
          )
        }
        return {
          productVariantId: variantId,
          quantity: item.getQuantity()
        }
      })
    }
  }
}
