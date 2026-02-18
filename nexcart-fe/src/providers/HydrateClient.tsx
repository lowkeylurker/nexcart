'use client'

import { HydrationBoundary, type DehydratedState } from '@tanstack/react-query'
import type { ReactNode } from 'react'

export function HydrateClient({
  state,
  children
}: {
  state: DehydratedState
  children: ReactNode
}) {
  return <HydrationBoundary state={state}>{children}</HydrationBoundary>
}
