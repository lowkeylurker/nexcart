import { OrderStatus, ShippingMethod } from '@prisma/client'
import { Expose, Type } from 'class-transformer'

import { BuyerMinimalResponseDto } from '~/common/dtos/buyer-response.dto'
import { OrderItemResponseDto } from '~/common/dtos/order-item-response.dto'
import { SellerMinimalResponseDto } from '~/common/dtos/seller-response.dto'
import { ShopResponseDto } from '~/common/dtos/shop-response.dto'

export class OrderResponseDto {
  @Expose()
  id: number

  @Expose()
  final_price: number

  @Expose()
  status: OrderStatus

  @Expose()
  note: string | null

  @Expose()
  shipping_fee: number

  @Expose()
  shipping_method: ShippingMethod

  @Expose()
  created_at: Date

  @Expose()
  updated_at: Date

  @Expose()
  @Type(() => BuyerMinimalResponseDto)
  buyer: BuyerMinimalResponseDto

  @Expose()
  @Type(() => SellerMinimalResponseDto)
  seller: SellerMinimalResponseDto

  @Expose()
  @Type(() => ShopResponseDto)
  shop: ShopResponseDto

  @Expose()
  @Type(() => OrderItemResponseDto)
  order_items: OrderItemResponseDto[]
}
