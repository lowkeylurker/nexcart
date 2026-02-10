import { Coupon } from '../aggregates/coupon.aggregate'

export interface ICouponRepository {
  findById(id: number): Promise<Coupon | null>
  findByCode(code: string): Promise<Coupon | null>
  findBySellerId(sellerId: string): Promise<Coupon[]>
  findActiveByProductId(productId: number): Promise<Coupon[]>
  save(coupon: Coupon): Promise<Coupon>
  delete(id: number): Promise<void>
}

export const COUPON_REPOSITORY_TOKEN = 'ICouponRepository'
