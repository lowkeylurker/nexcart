'use client'

import Autoplay from 'embla-carousel-autoplay'
import Image from 'next/image'
import Link from 'next/link'

import { ProductCard } from '@/components/features/product'
import {
  Carousel,
  CarouselContent,
  CarouselItem
} from '@/components/ui/carousel'
import { Category } from '@/types/entities/category'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

export default function CarouselCategories({
  categories
}: {
  categories: Category[]
}) {
  return (
    <Carousel plugins={[Autoplay({ playOnInit: true, delay: 10000 })]}>
      <CarouselContent>
        {categories.length > 0
          ? categories.map((category: Category) => (
              <CarouselItem
                className='basis-1/3 sm:basis-1/4 md:basis-1/5 lg:basis-1/6'
                key={category.id}
              >
                <Link
                  href={`/category/${category.slug}`}
                  className='flex cursor-pointer flex-col items-center rounded-lg border p-2 transition-shadow hover:shadow-md'
                >
                  <Image
                    width={96}
                    height={96}
                    src={category.thumbnail_url || DEFAULT_IMAGE_URL}
                    alt={category.name}
                    className='mb-2 h-24 w-24 rounded-lg object-cover'
                  />
                  <div className='line-clamp-1 text-center text-sm font-medium'>
                    {category.name}
                  </div>
                </Link>
              </CarouselItem>
            ))
          : [...Array(6)].map((_, index) => (
              <ProductCard product={null} key={index} loading={true} />
            ))}
      </CarouselContent>
    </Carousel>
  )
}
