import { Injectable } from '@nestjs/common'
import {
  Cart as PrismaCart,
  CartItem as PrismaCartItem,
  ProductVariant,
  Product
} from '@prisma/client'

import { Cart, CartStatus } from '../../domain/aggregates/cart.aggregate'
import { CartItem } from '../../domain/entities/cart-item.entity'

type PrismaCartItemWithVariant = PrismaCartItem & {
  productVariant: ProductVariant & { product: Product }
}

type PrismaCartWithItems = PrismaCart & {
  cartItems?: PrismaCartItemWithVariant[]
}

@Injectable()
export class CartMapper {
  static toDomain(prismaCart: PrismaCartWithItems): Cart {
    const cart = new Cart(
      prismaCart.id.toString(),
      prismaCart.buyerId, // Use buyerId as userId
      null, // No sessionId in original schema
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
            prismaCart.createdAt // Use cart creation as addedAt
          )
      )
      cart.setItems(items)
    }

    return cart
  }

  static toPersistence(cart: Cart): {
    cartId: number
    items: Array<{
      productVariantId: number
      quantity: number
    }>
  } {
    const cartId = parseInt(cart.getId(), 10)

    return {
      cartId: isNaN(cartId) ? 0 : cartId,
      items: cart.getItems().map((item) => ({
        productVariantId: parseInt(item.getId(), 10) || 0,
        quantity: item.getQuantity()
      }))
    }
  }
}
