/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'
import { SubmitHandler, useForm } from 'react-hook-form'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel
} from '@/components/ui/form'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Ratings } from '@/components/ui/ratings'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Brand } from '@/types/entities/brand'
import { Category } from '@/types/entities/category'

interface FilterFormData {
  filterByRate: string
  filterByPrice: string
  filterByCategory: string
  filterByBrand: string
}

export type SearchObjectType = {
  page?: string
  keyword?: string
  rating?: string
  minPrice?: string
  maxPrice?: string
  categoryId?: string
  brandId?: string
}

interface ProductFilterFormPropTypes {
  categories: Category[]
  brands: Brand[]
}
export default function ProductFilterForm({
  categories,
  brands
}: ProductFilterFormPropTypes) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const initialPriceFilter = () => {
    const min = searchParams.get('minPrice')
    const max = searchParams.get('maxPrice')
    if (min === '0' && max === '500000') return '1'
    if (min === '500000' && max === '1000000') return '500'
    if (min === '1000000' && max === '5000000') return '1000'
    if (min === '5000000' && max === '10000000') return '5000'
    if (min === '10000000') return '10000'
    return 'all'
  }

  const form = useForm<FilterFormData>({
    defaultValues: {
      filterByRate: searchParams.get('rating') || 'all',
      filterByPrice: initialPriceFilter(),
      filterByCategory: searchParams.get('categoryId') || '',
      filterByBrand: searchParams.get('brandId') || ''
    }
  })

  const getPriceRange = (rate: string) => {
    let minPrice = 0,
      maxPrice = 0
    switch (rate) {
      case '1':
        minPrice = 0
        maxPrice = 500000
        break
      case '500':
        minPrice = 500000
        maxPrice = 1000000
        break
      case '1000':
        minPrice = 1000000
        maxPrice = 5000000
        break
      case '5000':
        minPrice = 5000000
        maxPrice = 10000000
        break
      case '10000':
        minPrice = 10000000
        maxPrice = 1000000000
        break
      default:
        break
    }
    return { minPrice, maxPrice }
  }

  const handleFilter: SubmitHandler<FilterFormData> = (data) => {
    const searchObject: SearchObjectType = {}
    const keyword = searchParams.get('keyword')
    if (keyword) {
      searchObject.keyword = keyword
    }
    if (data.filterByRate && data.filterByRate !== 'all') {
      searchObject.rating = data.filterByRate
    }
    if (data.filterByPrice && data.filterByPrice !== 'all') {
      const { minPrice, maxPrice } = getPriceRange(data.filterByPrice)
      searchObject.minPrice = String(minPrice)
      searchObject.maxPrice = String(maxPrice)
    }
    if (data.filterByCategory) {
      searchObject.categoryId = data.filterByCategory
    }
    if (data.filterByBrand) {
      searchObject.brandId = data.filterByBrand
    }

    const searchPath = new URLSearchParams(
      searchObject as Record<string, string>
    ).toString()

    router.push(searchPath ? `?${searchPath}` : '?')
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFilter)} className='space-y-6'>
        <FormField
          control={form.control}
          name='filterByRate'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='text-base'>Số sao đánh giá</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className='flex flex-col gap-2'
                >
                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'all'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      Tất cả
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'5'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='flex cursor-pointer items-center gap-1.5 font-normal'>
                      <Ratings rating={5} variant='yellow' size={13} />
                      <span>từ 5 sao</span>
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'4'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='flex cursor-pointer items-center gap-1.5 font-normal'>
                      <Ratings rating={4} variant='yellow' size={13} />
                      <span>từ 4 sao</span>
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'3'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='flex cursor-pointer items-center gap-1.5 font-normal'>
                      <Ratings rating={3} variant='yellow' size={13} />
                      <span>từ 3 sao</span>
                    </FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='filterByPrice'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='text-base'>Khoảng giá</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className='flex flex-col gap-2'
                >
                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'all'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      Tất cả
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'1'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      {'< 500.000đ'}
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'500'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      500.000đ - 1.000.000đ
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'1000'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      1.000.000đ - 5.000.000đ
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'5000'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      5.000.000đ - 10.000.000đ
                    </FormLabel>
                  </FormItem>

                  <FormItem className='flex cursor-pointer items-center space-y-0 space-x-3 rounded-md px-4'>
                    <FormControl>
                      <RadioGroupItem value={'10000'} className='bg-white' />
                    </FormControl>
                    <FormLabel className='cursor-pointer font-normal'>
                      {'> 10.000.000đ'}
                    </FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='filterByCategory'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Danh mục sản phẩm</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder='Chọn danh mục sản phẩm' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories?.map((category: Category) => (
                    <SelectItem key={category?.id} value={String(category.id)}>
                      {category?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='filterByBrand'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Thương hiệu</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder='Chọn thương hiệu' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {brands?.map((brand) => (
                    <SelectItem key={brand.id} value={String(brand.id)}>
                      {brand?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        <Button type='submit' className='bg-mainColor2-800 w-full'>
          Lọc
        </Button>
      </form>
    </Form>
  )
}
