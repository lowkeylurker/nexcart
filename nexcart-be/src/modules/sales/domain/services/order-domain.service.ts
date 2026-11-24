import { Order, OrderPersistenceMetadata } from '../aggregates/order.aggregate'
import { Cart } from '../aggregates/cart.aggregate'
import { Money } from '../value-objects/money.vo'

export interface ProductPriceInfo {
  productId: string
  variantId: number
  sellerId: string
  shopId: number | null
  sku: string
  name: string
  price: number
}

export class OrderDomainService {
  static async convertCartToOrder(
    cart: Cart,
    orderNumber: string,
    productPrices: Map<string, ProductPriceInfo>,
    metadata?: OrderPersistenceMetadata
  ): Promise<Order> {
    if (cart.isEmpty()) {
      throw new Error('Cannot create order from empty cart')
    }

    const userId = cart.getUserId()
    if (!userId) {
      throw new Error('Cannot create order for guest cart')
    }

    const order = Order.create(userId, orderNumber)
    if (metadata) {
      order.setOrderMetadata(metadata)
    }

    for (const cartItem of cart.getItems()) {
      const priceInfo = productPrices.get(cartItem.getSku())
      if (!priceInfo) {
        throw new Error(`Price info not found for SKU: ${cartItem.getSku()}`)
      }

      order.addItem(
        priceInfo.productId,
        priceInfo.sku,
        priceInfo.name,
        new Money(priceInfo.price),
        cartItem.getQuantity(),
        priceInfo.variantId
      )
    }

    order.calculateTotal()

    return order
  }
}
