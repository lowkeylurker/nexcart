import { Cart } from '../aggregates/cart.aggregate'
import { Order, OrderPersistenceMetadata } from '../aggregates/order.aggregate'
import { Money } from '../value-objects/money.vo'

export interface ProductPriceInfo {
  productId: string
  variantId: number
  shopId: number | null
  sku: string
  name: string
  price: number
}

export interface CheckoutLineItem {
  sku: string
  quantity: number
}

export class OrderDomainService {
  static convertItemsToOrder(
    userId: string,
    items: CheckoutLineItem[],
    orderNumber: string,
    productPrices: Map<string, ProductPriceInfo>,
    metadata?: OrderPersistenceMetadata
  ): Order {
    if (items.length === 0) {
      throw new Error('Cannot create order from empty items')
    }

    if (!userId) {
      throw new Error('Cannot create order for guest user')
    }

    const order = Order.create(userId, orderNumber)
    if (metadata) {
      order.setOrderMetadata(metadata)
    }

    for (const item of items) {
      const priceInfo = productPrices.get(item.sku)
      if (!priceInfo) {
        throw new Error(`Price info not found for SKU: ${item.sku}`)
      }

      order.addItem(
        priceInfo.productId,
        priceInfo.sku,
        priceInfo.name,
        new Money(priceInfo.price),
        item.quantity,
        priceInfo.variantId
      )
    }

    order.calculateTotal()

    return order
  }

  static convertCartToOrder(
    cart: Cart,
    orderNumber: string,
    productPrices: Map<string, ProductPriceInfo>,
    metadata?: OrderPersistenceMetadata
  ): Order {
    const userId = cart.getUserId()
    if (!userId) {
      throw new Error('Cannot create order for guest cart')
    }

    return this.convertItemsToOrder(
      userId,
      cart.getItems().map((item) => ({
        sku: item.getSku(),
        quantity: item.getQuantity()
      })),
      orderNumber,
      productPrices,
      metadata
    )
  }
}
