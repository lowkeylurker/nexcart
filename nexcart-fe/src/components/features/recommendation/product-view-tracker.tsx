'use client'

import { useEffect } from 'react'

import { useViewHistory } from '@/hooks/useViewHistory'

interface ProductViewTrackerProps {
  productId: number
}

/**
 * Silent component that tracks product views
 * Add to Product Detail Page to record browsing history
 */
export function ProductViewTracker({ productId }: ProductViewTrackerProps) {
  const { addToHistory } = useViewHistory()

  useEffect(() => {
    if (productId) {
      addToHistory(productId)
    }
  }, [productId, addToHistory])

  // This component renders nothing
  return null
}
