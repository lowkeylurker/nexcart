'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useCallback, useState, FormEvent, useRef } from 'react'
import { toast } from 'sonner'

import { getProductsWithFiltersApi } from '@/features/product/product.service'
import { productKeys } from '@/features/product/queries'
import { useDebounceFn } from '@/hooks/useDebounceFn'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useAuth } from '@/providers/AuthProvider'
import { useUIStore, useCartStore } from '@/stores'
import type { ProductListItem } from '@/types/entities/product'

/**
 * Hook for navigation and header logic
 * Implements Container/Presentation pattern - extracts all logic from UI
 */
export function useNavigation() {
  const router = useRouter()
  const { signOut, isSignedIn, user: clerkUser } = useAuth()
  const { currentUser } = useCurrentUser()
  const queryClient = useQueryClient()

  // UI Store
  const {
    isSearchOverlayOpen,
    isUserMenuOpen,
    openSearchOverlay,
    closeSearchOverlay,
    setUserMenuOpen
  } = useUIStore()

  // Cart Store
  const { getCartItemCount } = useCartStore()

  // Search state
  const inputRef = useRef<HTMLInputElement>(null)
  const [searchProducts, setSearchProducts] = useState<ProductListItem[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Get cart item count
  const cartItemCount = getCartItemCount(isSignedIn, clerkUser?.id)

  // Navigation handlers
  const navigateToHome = useCallback(() => {
    router.push('/')
  }, [router])

  const navigateToCart = useCallback(() => {
    router.push('/cart')
  }, [router])

  const navigateToProfile = useCallback(() => {
    router.push('/user/profile')
  }, [router])

  const navigateToOrders = useCallback(() => {
    router.push('/user/orders')
  }, [router])

  const navigateToProduct = useCallback(
    (productSlug: string) => {
      router.push(`/product/${productSlug}`)
      closeSearchOverlay()
    },
    [router, closeSearchOverlay]
  )

  // Search handlers
  const handleSearchFocus = useCallback(() => {
    openSearchOverlay()
  }, [openSearchOverlay])

  const handleSearchBlur = useCallback(() => {
    inputRef.current?.blur()
    closeSearchOverlay()
    setSearchProducts([])
  }, [closeSearchOverlay])

  const handleSearchSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault()
      const searchValue = inputRef.current?.value
      if (searchValue) {
        router.push(`/product?keyword=${searchValue}`)
        handleSearchBlur()
        window.scrollTo(0, 0)
      }
    },
    [router, handleSearchBlur]
  )

  const handleSearchChange = useDebounceFn(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setIsSearching(true)
      const keyword = event.target.value
      if (!keyword) {
        setSearchProducts([])
        setIsSearching(false)
        return
      }
      const searchPath = `?q[name]=${keyword}`
      queryClient
        .fetchQuery({
          queryKey: productKeys.list(searchPath),
          queryFn: () => getProductsWithFiltersApi(searchPath)
        })
        .then((data) => {
          setSearchProducts(data?.products || [])
        })
        .finally(() => {
          setIsSearching(false)
        })
    },
    1000
  )

  // Logout handler
  const handleLogout = useCallback(async () => {
    const { clearLocalCart } = useCartStore.getState()
    clearLocalCart()
    toast.promise(signOut(), {
      loading: 'Đang đăng xuất...',
      success: () => 'Đăng xuất thành công!'
    })
  }, [signOut])

  return {
    // Auth state
    isSignedIn,
    clerkUser,
    currentUser,
    // UI state
    isSearchOverlayOpen,
    isUserMenuOpen,
    setUserMenuOpen,
    // Search state
    inputRef,
    searchProducts,
    isSearching,
    // Cart state
    cartItemCount,
    // Navigation actions
    navigateToHome,
    navigateToCart,
    navigateToProfile,
    navigateToOrders,
    navigateToProduct,
    // Search actions
    handleSearchFocus,
    handleSearchBlur,
    handleSearchSubmit,
    handleSearchChange,
    // Auth actions
    handleLogout
  }
}
