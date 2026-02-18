import { useQuery } from '@tanstack/react-query'

import {
  getAvailableServicesApi,
  getFeeApi,
  getListDistrictsByProvinceIdApi,
  getListProvincesApi,
  getListWardsByDistrictIdApi
} from './ghn.service'

export const ghnKeys = {
  all: ['ghn'] as const,
  provinces: () => [...ghnKeys.all, 'provinces'] as const,
  districts: (provinceId?: number) =>
    [...ghnKeys.all, 'districts', provinceId ?? 'unknown'] as const,
  wards: (districtId?: number) =>
    [...ghnKeys.all, 'wards', districtId ?? 'unknown'] as const,
  services: (params?: Record<string, number>) =>
    [...ghnKeys.all, 'services', params ?? {}] as const,
  fee: (params?: Record<string, unknown>) =>
    [...ghnKeys.all, 'fee', params ?? {}] as const
}

export const useGhnProvincesQuery = () =>
  useQuery({
    queryKey: ghnKeys.provinces(),
    queryFn: () => getListProvincesApi()
  })

export const useGhnDistrictsQuery = (provinceId?: number) =>
  useQuery({
    queryKey: ghnKeys.districts(provinceId),
    queryFn: () => getListDistrictsByProvinceIdApi(Number(provinceId)),
    enabled: !!provinceId
  })

export const useGhnWardsQuery = (districtId?: number) =>
  useQuery({
    queryKey: ghnKeys.wards(districtId),
    queryFn: () => getListWardsByDistrictIdApi(Number(districtId)),
    enabled: !!districtId
  })

export const useGhnAvailableServicesQuery = (params?: Record<string, number>) =>
  useQuery({
    queryKey: ghnKeys.services(params),
    queryFn: () => getAvailableServicesApi(params ?? {}),
    enabled: !!params
  })

export const useGhnFeeQuery = (params?: Record<string, unknown>) =>
  useQuery({
    queryKey: ghnKeys.fee(params),
    queryFn: () => getFeeApi(params ?? {}),
    enabled: !!params
  })
