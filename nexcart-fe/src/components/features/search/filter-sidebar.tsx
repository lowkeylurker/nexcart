'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Ratings } from '@/components/ui/ratings'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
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
    router.push(q ? `/search?q=${q}` : '/search')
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
    return price.toLocaleString('vi-VN') + 'đ'
  }

  return (
    <aside className='w-64 shrink-0'>
      <div className='sticky top-24 space-y-4'>
        <div className='flex items-center justify-between'>
          <h2 className='text-lg font-semibold'>Bộ lọc</h2>
          <Button variant='ghost' size='sm' onClick={clearFilters}>
            Xóa tất cả
          </Button>
        </div>

        <Separator />

        <Accordion
          type='multiple'
          defaultValue={['price', 'categories', 'brands', 'rating']}
          className='w-full'
        >
          {/* Price Range Filter */}
          <AccordionItem value='price'>
            <AccordionTrigger className='text-sm font-medium'>
              Khoảng giá
            </AccordionTrigger>
            <AccordionContent className='space-y-4 pt-2'>
              <Slider
                value={priceRange}
                onValueChange={(value) =>
                  setPriceRange(value as [number, number])
                }
                max={maxPrice}
                step={100000}
                className='w-full'
              />
              <div className='text-muted-foreground flex items-center justify-between text-sm'>
                <span>{formatPrice(priceRange[0])}</span>
                <span>{formatPrice(priceRange[1])}</span>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Categories Filter */}
          {categories.length > 0 && (
            <AccordionItem value='categories'>
              <AccordionTrigger className='text-sm font-medium'>
                Danh mục
              </AccordionTrigger>
              <AccordionContent className='space-y-2 pt-2'>
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className='flex items-center space-x-2'
                  >
                    <Checkbox
                      id={`category-${category.id}`}
                      checked={selectedCategories.includes(category.id)}
                      onCheckedChange={() => toggleCategory(category.id)}
                    />
                    <Label
                      htmlFor={`category-${category.id}`}
                      className='cursor-pointer text-sm font-normal'
                    >
                      {category.name}
                    </Label>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Brands Filter */}
          {brands.length > 0 && (
            <AccordionItem value='brands'>
              <AccordionTrigger className='text-sm font-medium'>
                Thương hiệu
              </AccordionTrigger>
              <AccordionContent className='space-y-2 pt-2'>
                {brands.map((brand) => (
                  <div key={brand.id} className='flex items-center space-x-2'>
                    <Checkbox
                      id={`brand-${brand.id}`}
                      checked={selectedBrands.includes(brand.id)}
                      onCheckedChange={() => toggleBrand(brand.id)}
                    />
                    <Label
                      htmlFor={`brand-${brand.id}`}
                      className='cursor-pointer text-sm font-normal'
                    >
                      {brand.name}
                    </Label>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Rating Filter */}
          <AccordionItem value='rating'>
            <AccordionTrigger className='text-sm font-medium'>
              Đánh giá
            </AccordionTrigger>
            <AccordionContent className='space-y-2 pt-2'>
              {[4, 3, 2, 1].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setMinRating(rating)}
                  className={`flex w-full items-center gap-2 rounded-md p-2 text-sm transition-colors ${
                    minRating === rating
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-muted'
                  }`}
                >
                  <Ratings rating={rating} variant='yellow' size={16} />
                  <span>trở lên</span>
                </button>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <Button onClick={applyFilters} className='w-full'>
          Áp dụng bộ lọc
        </Button>
      </div>
    </aside>
  )
}
