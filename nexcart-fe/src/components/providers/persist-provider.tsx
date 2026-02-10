'use client'

import React, { useEffect, useState } from 'react'

import Loader from '../feedback/loader/loader'

/**
 * PersistProvider - Zustand-based provider
 * Replaces the old Redux PersistProvider
 * Handles hydration of persisted Zustand stores
 */
export default function PersistProvider({
  children
}: {
  children: React.ReactNode
}) {
  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    // Zustand with persist middleware handles hydration automatically
    // This ensures we wait for client-side hydration before rendering
    setIsHydrated(true)
  }, [])

  if (!isHydrated) {
    return <Loader />
  }

  return <>{children}</>
}
