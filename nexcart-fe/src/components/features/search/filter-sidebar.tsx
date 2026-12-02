'use client'

import { Star } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { CatalogFilterPanel } from '@/components/features/product/catalog-filter-panel'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { Brand } from '@/types/entities/brand'
import { Category } from '@/types/entities/category'

interface FilterSidebarProps {
  categories: Category[]
  brands: Brand[]
  maxPrice?: number
}

export function FilterSidebar({
  categories,
  brands,
  maxPrice = 10000000
}: FilterSidebarProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Price range state
  const [priceRange, setPriceRange] = useState<[number, number]>([0, maxPrice])

  // Category selection
  const [selectedCategories, setSelectedCategories] = useState<number[]>([])

  // Brand selection
  const [selectedBrands, setSelectedBrands] = useState<number[]>([])

  // Rating filter
  const [minRating, setMinRating] = useState<number>(0)

  // Initialize from URL params
  useEffect(() => {
    const minPrice = searchParams.get('minPrice')
    const maxPriceParam = searchParams.get('maxPrice')
    const categoryIds = searchParams.get('categories')
    const brandIds = searchParams.get('brands')
    const rating = searchParams.get('rating')

    if (minPrice || maxPriceParam) {
      setPriceRange([
        minPrice ? parseInt(minPrice) : 0,
        maxPriceParam ? parseInt(maxPriceParam) : maxPrice
      ])
    }

    if (categoryIds) {
      setSelectedCategories(categoryIds.split(',').map(Number))
    }

    if (brandIds) {
      setSelectedBrands(brandIds.split(',').map(Number))
    }

    if (rating) {
      setMinRating(parseInt(rating))
    }
  }, [searchParams, maxPrice])

  // Build URL and navigate
  const applyFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())

    // Query
    const q = searchParams.get('q')
    if (q) params.set('q', q)

    // Price
    if (priceRange[0] > 0) {
      params.set('minPrice', priceRange[0].toString())
    } else {
      params.delete('minPrice')
    }

    if (priceRange[1] < maxPrice) {
      params.set('maxPrice', priceRange[1].toString())
    } else {
      params.delete('maxPrice')
    }

    // Categories
    if (selectedCategories.length > 0) {
      params.set('categories', selectedCategories.join(','))
    } else {
      params.delete('categories')
    }

    // Brands
    if (selectedBrands.length > 0) {
      params.set('brands', selectedBrands.join(','))
    } else {
      params.delete('brands')
    }

    // Rating
    if (minRating > 0) {
      params.set('rating', minRating.toString())
    } else {
      params.delete('rating')
    }

    router.push(`/search?${params.toString()}`)
  }, [
    router,
    searchParams,
    priceRange,
    selectedCategories,
    selectedBrands,
    minRating,
    maxPrice
  ])

  const clearFilters = () => {
    setPriceRange([0, maxPrice])
    setSelectedCategories([])
    setSelectedBrands([])
    setMinRating(0)

    const q = searchParams.get('q')
    router.push(q ? `/search?${new URLSearchParams({ q })}` : '/search')
  }

  const toggleCategory = (categoryId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  const toggleBrand = (brandId: number) => {
    setSelectedBrands((prev) =>
      prev.includes(brandId)
        ? prev.filter((id) => id !== brandId)
        : [...prev, brandId]
    )
  }

  const formatPrice = (price: number) => {
    return price.toLocaleString('vi-VN') + ' ₫'
  }

  const optionGroups = [
    {
      value: 'categories',
      label: 'Danh mục',
      options: categories,
      selected: selectedCategories,
      toggle: toggleCategory
    },
    {
      value: 'brands',
      label: 'Thương hiệu',
      options: brands,
      selected: selectedBrands,
      toggle: toggleBrand
    }
  ].filter(({ options }) => options.length > 0)

  return (
    <CatalogFilterPanel>
      <div className='space-y-3'>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          onClick={clearFilters}
          className='text-accent-deep -mt-1 ml-auto flex h-8 px-2 text-xs'
        >
          Xóa bộ lọc
        </Button>

        <Accordion
          type='multiple'
          defaultValue={['price', 'categories', 'brands', 'rating']}
          className='border-rule w-full border-t'
        >
          <AccordionItem value='price' className='border-rule'>
            <AccordionTrigger className='py-3 font-semibold'>
              Khoảng giá
            </AccordionTrigger>
            <AccordionContent className='space-y-3 px-1 pt-1'>
              <Slider
                value={priceRange}
                onValueChange={(value) =>
                  setPriceRange(value as [number, number])
                }
                max={maxPrice}
                step={100000}
              />
              <div className='text-muted-ink flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs tabular-nums'>
                <span className='min-w-0 wrap-anywhere'>
                  {formatPrice(priceRange[0])}
                </span>
                <span className='min-w-0 wrap-anywhere'>
                  {formatPrice(priceRange[1])}
                </span>
              </div>
            </AccordionContent>
          </AccordionItem>

          {optionGroups.map(({ value, label, options, selected, toggle }) => (
            <AccordionItem key={value} value={value} className='border-rule'>
              <AccordionTrigger className='py-3 font-semibold'>
                {label}
              </AccordionTrigger>
              <AccordionContent className='space-y-0.5 pb-3'>
                {options.map(({ id, name }) => (
                  <label
                    key={id}
                    className='hover:bg-paper-2 has-[[data-state=checked]]:bg-paper-2 rounded-control grid min-h-8 min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-2 py-1 text-sm leading-5'
                  >
                    <Checkbox
                      checked={selected.includes(id)}
                      onCheckedChange={() => toggle(id)}
                    />
                    <span className='wrap-anywhere'>{name}</span>
                  </label>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}

          <AccordionItem value='rating'>
            <AccordionTrigger className='py-3 font-semibold'>
              Đánh giá
            </AccordionTrigger>
            <AccordionContent className='space-y-0.5 pb-1'>
              {[4, 3, 2, 1].map((rating) => (
                <button
                  key={rating}
                  type='button'
                  aria-pressed={minRating === rating}
                  onClick={() => setMinRating(rating)}
                  className={cn(
                    'hover:bg-paper-2 rounded-control flex min-h-8 w-full cursor-pointer items-center gap-2 px-2 py-1 text-left text-sm',
                    minRating === rating &&
                      'bg-paper-2 text-accent-deep font-semibold'
                  )}
                >
                  <Star
                    aria-hidden='true'
                    className='text-accent-deep size-4 shrink-0'
                  />
                  Từ {rating} sao
                </button>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <Button type='button' onClick={applyFilters} className='w-full'>
          Áp dụng bộ lọc
        </Button>
      </div>
    </CatalogFilterPanel>
  )
}
