'use client'

import { useRouter, useSearchParams } from 'next/navigation'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Brand } from '@/types/entities/brand'
import { Category } from '@/types/entities/category'

const priceOptions = [
  { value: 'all', label: 'Mọi mức giá' },
  { value: '1', label: 'Dưới 500 nghìn' },
  { value: '500', label: '500 nghìn – 1 triệu' },
  { value: '1000', label: '1 – 5 triệu' },
  { value: '5000', label: '5 – 10 triệu' },
  { value: '10000', label: 'Từ 10 triệu' }
]

const ratingOptions = [
  { value: 'all', label: 'Mọi mức đánh giá' },
  { value: '5', label: '5 sao' },
  { value: '4', label: 'Từ 4 sao' },
  { value: '3', label: 'Từ 3 sao' }
]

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
  lockCategory?: boolean
}
export default function ProductFilterForm({
  categories,
  brands,
  lockCategory = false
}: ProductFilterFormPropTypes) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const minPriceParam = searchParams.get('minPrice')
  const maxPriceParam = searchParams.get('maxPrice')

  const initialPriceFilter = () => {
    const min = minPriceParam
    const max = maxPriceParam
    if (min === '0' && max === '500000') return '1'
    if (min === '500000' && max === '1000000') return '500'
    if (min === '1000000' && max === '5000000') return '1000'
    if (min === '5000000' && max === '10000000') return '5000'
    if (min === '10000000' && (!lockCategory || max === '1000000000')) {
      return '10000'
    }
    if (lockCategory && (min || max)) return 'custom'
    return 'all'
  }
  const priceFilter = initialPriceFilter()

  const form = useForm<FilterFormData>({
    defaultValues: {
      filterByRate: searchParams.get('rating') || 'all',
      filterByPrice: priceFilter,
      filterByCategory: searchParams.get('categoryId') || 'all',
      filterByBrand: searchParams.get('brandId') || 'all'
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
    if (data.filterByPrice === 'custom') {
      if (minPriceParam) searchObject.minPrice = minPriceParam
      if (maxPriceParam) searchObject.maxPrice = maxPriceParam
    } else if (data.filterByPrice && data.filterByPrice !== 'all') {
      const { minPrice, maxPrice } = getPriceRange(data.filterByPrice)
      searchObject.minPrice = String(minPrice)
      searchObject.maxPrice = String(maxPrice)
    }
    if (!lockCategory && data.filterByCategory !== 'all') {
      searchObject.categoryId = data.filterByCategory
    }
    if (data.filterByBrand !== 'all') {
      searchObject.brandId = data.filterByBrand
    }

    const searchPath = new URLSearchParams(
      searchObject as Record<string, string>
    ).toString()

    router.push(searchPath ? `?${searchPath}` : '?')
  }

  const radioSections = [
    {
      name: 'filterByPrice',
      label: 'Khoảng giá (₫)',
      options:
        priceFilter === 'custom'
          ? [{ value: 'custom', label: 'Giá từ liên kết' }, ...priceOptions]
          : priceOptions
    },
    {
      name: 'filterByRate',
      label: 'Đánh giá',
      options: ratingOptions
    }
  ] as const

  const selectSections = [
    ...(!lockCategory
      ? [
          {
            name: 'filterByCategory' as const,
            label: 'Danh mục',
            allLabel: 'Tất cả danh mục',
            options: categories
          }
        ]
      : []),
    {
      name: 'filterByBrand' as const,
      label: 'Thương hiệu',
      allLabel: 'Tất cả thương hiệu',
      options: brands
    }
  ]

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFilter)} className='space-y-4'>
        {selectSections.map(({ name, label, allLabel, options }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem className='grid-cols-[minmax(0,1fr)] gap-1.5'>
                <FormLabel className='text-sm font-semibold'>{label}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className='dark:bg-paper w-full min-w-0 rounded-control bg-paper *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate'>
                      <SelectValue placeholder={allLabel} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className='max-w-[min(22rem,calc(100dvw-1.5rem))] font-sans'>
                    <SelectItem value='all'>{allLabel}</SelectItem>
                    {options.map(({ id, name }) => (
                      <SelectItem
                        key={id}
                        value={String(id)}
                        className='wrap-anywhere'
                      >
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        ))}

        {radioSections.map(({ name, label, options }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <fieldset className='border-rule min-w-0 border-b pb-3'>
                <legend className='mb-1.5 text-sm font-semibold'>
                  {label}
                </legend>
                <RadioGroup
                  aria-label={label}
                  onValueChange={field.onChange}
                  value={field.value}
                  className='gap-0.5'
                >
                  {options.map(({ value, label }) => (
                    <label
                      key={value}
                      className='hover:bg-paper-2 has-[[data-state=checked]]:bg-paper-2 rounded-control grid min-h-8 min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-2 text-sm leading-5'
                    >
                      <RadioGroupItem value={value} className='bg-paper' />
                      <span className='wrap-anywhere'>{label}</span>
                    </label>
                  ))}
                </RadioGroup>
              </fieldset>
            )}
          />
        ))}

        <Button type='submit' className='w-full'>
          Áp dụng bộ lọc
        </Button>
      </form>
    </Form>
  )
}
