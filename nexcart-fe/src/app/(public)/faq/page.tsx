'use client'

import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Container } from '@/components/ui/container'
import { Input } from '@/components/ui/input'
import {
  FAQ_CATEGORIES,
  FAQ_DATA,
  FAQCategory,
  FAQItem
} from '@/lib/constants/faq-data'

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<FAQCategory | 'all'>(
    'all'
  )

  // Filter FAQ items based on search and category
  const filteredFAQs = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchesSearch =
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory

      return matchesSearch && matchesCategory
    })
  }, [searchQuery, selectedCategory])

  // Group filtered FAQs by category
  const groupedFAQs = useMemo(() => {
    const groups: Record<FAQCategory, FAQItem[]> = {
      buying: [],
      selling: [],
      shipping: [],
      returns: []
    }

    filteredFAQs.forEach((item) => {
      groups[item.category].push(item)
    })

    return groups
  }, [filteredFAQs])

  return (
    <>
      {/* Hero Section */}
      <section className='from-primary/90 via-primary bg-gradient-to-br to-violet-600 py-16 text-white'>
        <Container>
          <div className='mx-auto max-w-2xl text-center'>
            <h1 className='mb-4 text-3xl font-bold md:text-4xl'>
              Chúng tôi có thể giúp gì cho bạn?
            </h1>
            <p className='mb-8 text-white/80'>
              Tìm câu trả lời cho các câu hỏi thường gặp về NexCart
            </p>

            {/* Search Bar */}
            <div className='relative'>
              <Search className='absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400' />
              <Input
                type='text'
                placeholder='Tìm kiếm câu hỏi...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='h-14 bg-white pl-12 text-gray-900 placeholder:text-gray-400'
              />
            </div>
          </div>
        </Container>
      </section>

      {/* Category Filter */}
      <section className='border-b bg-white py-4 dark:bg-gray-900'>
        <Container>
          <div className='flex flex-wrap justify-center gap-2'>
            <Badge
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              className='cursor-pointer px-4 py-2 text-sm'
              onClick={() => setSelectedCategory('all')}
            >
              Tất cả
            </Badge>
            {(Object.keys(FAQ_CATEGORIES) as FAQCategory[]).map((category) => (
              <Badge
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                className='cursor-pointer px-4 py-2 text-sm'
                onClick={() => setSelectedCategory(category)}
              >
                {FAQ_CATEGORIES[category]}
              </Badge>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ Content */}
      <section className='py-12'>
        <Container>
          {filteredFAQs.length === 0 ? (
            <div className='py-12 text-center'>
              <p className='text-gray-500'>
                Không tìm thấy câu hỏi phù hợp. Vui lòng thử tìm kiếm với từ
                khóa khác.
              </p>
            </div>
          ) : selectedCategory === 'all' ? (
            // Show grouped by category
            <div className='space-y-10'>
              {(Object.keys(FAQ_CATEGORIES) as FAQCategory[]).map(
                (category) =>
                  groupedFAQs[category].length > 0 && (
                    <div key={category}>
                      <h2 className='mb-4 text-xl font-semibold text-gray-900 dark:text-white'>
                        {FAQ_CATEGORIES[category]}
                      </h2>
                      <Accordion
                        type='single'
                        collapsible
                        className='space-y-2'
                      >
                        {groupedFAQs[category].map((item) => (
                          <AccordionItem
                            key={item.id}
                            value={item.id}
                            className='rounded-lg border bg-white px-4 dark:bg-gray-800'
                          >
                            <AccordionTrigger className='text-left hover:no-underline'>
                              {item.question}
                            </AccordionTrigger>
                            <AccordionContent className='text-gray-600 dark:text-gray-300'>
                              {item.answer}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </div>
                  )
              )}
            </div>
          ) : (
            // Show flat list for single category
            <Accordion type='single' collapsible className='space-y-2'>
              {filteredFAQs.map((item) => (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className='rounded-lg border bg-white px-4 dark:bg-gray-800'
                >
                  <AccordionTrigger className='text-left hover:no-underline'>
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className='text-gray-600 dark:text-gray-300'>
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </Container>
      </section>

      {/* Contact CTA */}
      <section className='bg-gray-100 py-12 dark:bg-gray-900'>
        <Container>
          <div className='text-center'>
            <h2 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
              Vẫn chưa tìm thấy câu trả lời?
            </h2>
            <p className='mb-4 text-gray-600 dark:text-gray-300'>
              Liên hệ với đội ngũ hỗ trợ của chúng tôi
            </p>
            <div className='flex flex-wrap justify-center gap-4'>
              <a
                href='mailto:support@nexcart.vn'
                className='bg-primary hover:bg-primary/90 rounded-lg px-6 py-2 text-white transition-colors'
              >
                Email hỗ trợ
              </a>
              <a
                href='tel:1900123456'
                className='rounded-lg border border-gray-300 px-6 py-2 text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
              >
                Hotline: 1900 xxxx xx
              </a>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
