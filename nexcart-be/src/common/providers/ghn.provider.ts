import { ObjectId } from 'mongodb'

export interface GhnProvince {
  ProvinceID: number
  ProvinceName: string
  NameExtension: string
}

export interface GhnDistrict {
  DistrictID: number
  ProvinceID: number
  DistrictName: string
}

export interface GhnWard {
  WardCode: string
  WardName: string
  DistrictID: number
}

export class GhnOrder {
  from_name: string
  from_phone: string
  from_address: string
  from_ward_name: string
  from_district_name: string
  from_province_name: string
  to_name: string
  to_phone: string
  to_address: string
  to_ward_name: string
  to_district_name: string
  to_province_name: string
  return_phone: string
  return_address: string
  return_district_name: string
  return_ward_name: string
  return_province_name: string
  client_order_code: string | null
  cod_amount: number = 0
  content: string = ''
  weight: number
  length: number
  width: number
  height: number
  pick_station_id: number
  insurance_value: number = 0
  coupon: string
  service_type_id: number
  payment_type_id: number
  note: string
  required_note: string
  pickup_time: number
  Items: {
    name: string
    code: string | ObjectId
    quantity: number
    price: number
    length: number
    weight: number
    width: number
    height: number
  }[]
  cod_failed_amount: number
}

export type CreateOrderResponse = {
  expected_delivery_time: Date
  fee: {
    coupon: number
    insurance: number
    main_service: number
    r2s: number
    return: number
    station_do: number
    station_pu: number
  }
  order_code: string
  sort_code: string
  total_fee: string
  trans_type: string
  ward_encode: string
}
