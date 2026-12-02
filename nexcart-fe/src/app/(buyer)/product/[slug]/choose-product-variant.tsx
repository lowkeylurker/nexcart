/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useEffect, useRef, useState } from 'react'

import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useVariantHandling } from '@/contexts/variant-handling-context'
import { Product, ProductListItem, ProductVariant } from '@/types/entities/product'

function getVariantStock(variant: ProductVariant): number {
  return (
    variant.stock ??
    variant.shop_product_variants?.reduce(
      (sum, item) => sum + item.stock_quantity,
      0
    ) ??
    0
  )
}

export default function ChooseProductVariant({
  product
}: {
  product: Product | ProductListItem
}) {
  const {
    productVariantId,
    setProductVariantId,
    productEndPrice,
    setProductEndPrice,
    discount,
    setDiscount
  } = useVariantHandling()

  const variants = product?.product_variants || []
  const hasOptionMatrix = variants.some(
    (v) => (v.product_variant_option_values || []).length > 0
  )

  const mapOptionWithOptionValue = useRef<Map<number, Set<number>>>(new Map())
  const mapProductVariantWithOptionAndOptionValue = useRef<
    Map<number, number[][]>
  >(new Map())
  const mapIdOption = useRef<Map<number, string>>(new Map())
  const mapIdOptionValue = useRef<Map<number, string>>(new Map())
  const chosenOptionsMap = useRef<Map<number, number>>(new Map())
  const [_, forceUpdate] = useState(0)

  useEffect(() => {
    if (!variants.length) return

    mapOptionWithOptionValue.current.clear()
    mapProductVariantWithOptionAndOptionValue.current.clear()
    mapIdOption.current.clear()
    mapIdOptionValue.current.clear()

    if (!hasOptionMatrix) {
      const preferred =
        variants.find((v) => getVariantStock(v) > 0) || variants[0]
      if (preferred) {
        setProductVariantId(preferred.id)
      }
      return
    }

    variants.forEach((pv) => {
      const options: number[][] = []
      pv.product_variant_option_values.forEach((pvov) => {
        const optionValue = pvov.option_value
        const { id, name } = optionValue.option

        mapIdOption.current.set(id, name)
        mapIdOptionValue.current.set(optionValue.id, optionValue.value)

        const arr = mapOptionWithOptionValue.current.get(id) ?? new Set()
        arr.add(optionValue.id)
        mapOptionWithOptionValue.current.set(id, arr)
        options.push([id, optionValue.id])
      })
      mapProductVariantWithOptionAndOptionValue.current.set(pv.id, options)
    })
    chosenOptionsMap.current = new Map(
      [...mapOptionWithOptionValue.current].map(([key, value]) => [
        key,
        [...value][0]
      ])
    )
    mapProductVariantWithOptionAndOptionValue.current.forEach((value, key) => {
      if (deepEqual2D(value, [...chosenOptionsMap.current])) {
        setProductVariantId(key)
      }
    })
    forceUpdate((x) => x + 1)
  }, [product])

  useEffect(() => {
    if (!variants.length) return
    const pv = variants.find((v) => v.id === productVariantId) || variants[0]
    if (pv) {
      if (pv.id !== productVariantId) {
        setProductVariantId(pv.id)
      }
      setProductEndPrice(Number(pv.price) || 0)
      setDiscount(Number(pv.discount) || 0)
    }
  }, [product, productVariantId])

  const deepEqual2D = (arr1: number[][], arr2: number[][]) => {
    if (arr1.length !== arr2.length) return false
    for (let i = 0; i < arr1.length; i++) {
      const row1 = arr1[i]
      const row2 = arr2[i]
      if (row1.length !== row2.length) return false
      for (let j = 0; j < row1.length; j++) {
        if (row1[j] !== row2[j]) return false
      }
    }
    return true
  }

  const handleChooseOptions = (key: number, value: number) => {
    chosenOptionsMap.current.set(key, value)
    mapProductVariantWithOptionAndOptionValue.current.forEach(
      (variantOptions, id) => {
        if (deepEqual2D(variantOptions, [...chosenOptionsMap.current])) {
          setProductVariantId(id)
        }
      }
    )
  }

  const finalPrice = Math.max(
    0,
    Math.round(productEndPrice * (1 - discount / 100))
  )

  return (
    <>
      <div className='mt-4 flex flex-wrap items-baseline gap-3'>
        <div className='font-mono-spec text-ink text-2xl font-semibold sm:text-3xl'>
          {finalPrice.toLocaleString('vi-VN')}đ
        </div>

        {discount > 0 && (
          <>
            <span className='bg-signal text-accent-ink font-mono-spec rounded-control px-2 py-0.5 text-xs font-semibold'>
              -{discount}%
            </span>
            <div className='font-mono-spec text-muted-ink text-sm line-through'>
              {productEndPrice.toLocaleString('vi-VN')}đ
            </div>
          </>
        )}
      </div>

      {hasOptionMatrix ? (
        <div className='mt-6 space-y-6'>
          {Array.from(mapOptionWithOptionValue.current).map(([key, value]) => (
            <fieldset className='space-y-3' key={key}>
              <legend className='text-ink text-sm font-semibold'>
                {mapIdOption.current.get(key)}
              </legend>
              <RadioGroup
                className='grid grid-cols-3 gap-2'
                defaultValue={Array.from(value)[0].toString()}
                onValueChange={(val) => handleChooseOptions(key, Number(val))}
              >
                {Array.from(value).map((item) => (
                  <label
                    key={item}
                    className='border-rule has-data-[state=checked]:border-ink has-data-[state=checked]:bg-paper-2 relative flex cursor-pointer flex-col items-center gap-2 rounded-control border px-3 py-2.5 text-center transition-colors has-data-[state=checked]:border-2'
                  >
                    <RadioGroupItem
                      id={String(item)}
                      value={String(item)}
                      className='sr-only after:absolute after:inset-0'
                    />
                    <span className='text-ink text-sm font-medium'>
                      {mapIdOptionValue.current.get(item)}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </fieldset>
          ))}
        </div>
      ) : (
        variants.length > 0 && (
          <div className='mt-6 space-y-2.5'>
            <div className='text-ink text-sm font-semibold'>
              Phân loại sản phẩm
            </div>
            <div className='flex flex-wrap gap-2'>
              {variants.map((variant) => {
                const stock = getVariantStock(variant)
                const isSelected = variant.id === productVariantId
                const isOutOfStock = stock <= 0
                return (
                  <button
                    key={variant.id}
                    type='button'
                    onClick={() => setProductVariantId(variant.id)}
                    className={`rounded-control border px-3.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-ink bg-chrome text-on-chrome'
                        : 'border-rule bg-paper text-ink hover:border-ink'
                    } ${isOutOfStock ? 'opacity-50' : ''}`}
                  >
                    <div className='text-sm font-medium'>{variant.name}</div>
                    <div
                      className={`font-mono-spec text-[11px] ${
                        isSelected ? 'text-signal' : 'text-muted-ink'
                      }`}
                    >
                      {isOutOfStock ? 'Hết hàng' : `Còn ${stock} · ${variant.sku}`}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )
      )}
    </>
  )
}
