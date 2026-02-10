'use client'

import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'nexcart_view_history'
const MAX_HISTORY_LENGTH = 10

export interface ViewHistoryItem {
  productId: number
  viewedAt: number
}

/**
 * Hook for tracking user's product view history
 * Stores recently viewed product IDs in localStorage
 */
export function useViewHistory() {
  const [history, setHistory] = useState<ViewHistoryItem[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as ViewHistoryItem[]
        setHistory(parsed)
      }
    } catch {
      // Ignore localStorage errors (e.g., SSR, privacy mode)
      console.warn('Failed to load view history from localStorage')
    }
    setIsLoaded(true)
  }, [])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (!isLoaded) return

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
    } catch {
      console.warn('Failed to save view history to localStorage')
    }
  }, [history, isLoaded])

  /**
   * Add a product to view history
   * - Removes duplicates (keeps the most recent view)
   * - Limits to MAX_HISTORY_LENGTH items
   */
  const addToHistory = useCallback((productId: number) => {
    setHistory((prev) => {
      // Remove existing entry for this product
      const filtered = prev.filter((item) => item.productId !== productId)

      // Add new entry at the beginning (most recent first)
      const newHistory: ViewHistoryItem[] = [
        { productId, viewedAt: Date.now() },
        ...filtered
      ].slice(0, MAX_HISTORY_LENGTH)

      return newHistory
    })
  }, [])

  /**
   * Clear all view history
   */
  const clearHistory = useCallback(() => {
    setHistory([])
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore errors
    }
  }, [])

  /**
   * Get array of product IDs (newest first)
   */
  const getProductIds = useCallback((): number[] => {
    return history.map((item) => item.productId)
  }, [history])

  /**
   * Check if a product is in history
   */
  const isInHistory = useCallback(
    (productId: number): boolean => {
      return history.some((item) => item.productId === productId)
    },
    [history]
  )

  return {
    history,
    isLoaded,
    addToHistory,
    clearHistory,
    getProductIds,
    isInHistory
  }
}
