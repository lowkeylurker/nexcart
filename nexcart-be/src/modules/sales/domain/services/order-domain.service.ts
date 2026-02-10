import { Cart } from '../aggregates/cart.aggregate'
import { Order } from '../aggregates/order.aggregate'
import { Money } from '../value-objects/money.vo'

export interface ProductPriceInfo {
  productId: string
  sku: string
  name: string
  price: number
}

export class OrderDomainService {
  static async convertCartToOrder(
    cart: Cart,
    orderNumber: string,
    productPrices: Map<string, ProductPriceInfo>
  ): Promise<Order> {
    if (cart.isEmpty()) {
      throw new Error('Cannot create order from empty cart')
    }

    const userId = cart.getUserId()
    if (!userId) {
      throw new Error('Cannot create order for guest cart')
    }

    const order = Order.create(userId, orderNumber)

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
        cartItem.getQuantity()
      )
    }

    order.calculateTotal()

    return order
  }
}
