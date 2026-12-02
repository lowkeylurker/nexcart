'use client'

import { ArrowRightIcon, LogInIcon, SearchIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { LuShoppingCart } from 'react-icons/lu'

import Notification from '@/components/feedback/notification/notification'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useNavigation } from '@/hooks/useNavigation'
import { useUIStore } from '@/stores'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

import CartDrawer from '../../../cart/CartDrawer'

import MenuBar from './menu-bar'

/**
 * BuyerHeader Component — Hallmark Sport editorial storefront header.
 */
export default function BuyerHeader() {
  const {
    isSignedIn,
    clerkUser,
    currentUser,
    isSearchOverlayOpen,
    isUserMenuOpen,
    setUserMenuOpen,
    inputRef,
    searchProducts,
    isSearching,
    cartItemCount,
    navigateToHome,
    navigateToProfile,
    navigateToOrders,
    navigateToProduct,
    handleSearchFocus,
    handleSearchBlur,
    handleSearchSubmit,
    handleSearchChange,
    handleLogout
  } = useNavigation()

  const { openCartDrawer } = useUIStore()

  return (
    <>
      <header className='bg-paper border-ink fixed top-0 left-0 z-50 w-full border-b-2'>
        <Container>
          <div className='flex h-16 items-center justify-between gap-2 sm:gap-4'>
            <button
              type='button'
              onClick={navigateToHome}
              aria-label='NexCart Badminton — Trang chủ'
              className='flex shrink-0 cursor-pointer items-center gap-2.5 text-left'
            >
              <span className='bg-signal text-accent-ink font-display-sport inline-flex h-8 w-8 items-center justify-center rounded-control text-lg'>
                NC
              </span>
              <span className='hidden flex-col leading-none sm:flex'>
                <span className='font-display-sport text-ink text-xl tracking-tight'>
                  NexCart
                </span>
                <span className='text-muted-ink text-xs leading-none'>
                  Badminton Shop
                </span>
              </span>
            </button>

            <div className='max-w-xl min-w-0 flex-1'>
              <form onSubmit={handleSearchSubmit} className='relative w-full'>
                <Input
                  className='bg-paper-2 border-rule text-ink placeholder:text-muted-ink focus:bg-paper h-10 w-full rounded-control ps-9 pe-10 text-sm'
                  placeholder='Tìm vợt, giày, cước đan...'
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  onChange={handleSearchChange}
                  ref={inputRef}
                />
                <div className='text-muted-ink pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3'>
                  <SearchIcon size={16} />
                </div>
                <button
                  className='text-ink hover:text-accent-deep absolute inset-y-0 end-0 flex h-full w-9 cursor-pointer items-center justify-center rounded-e-control transition-colors outline-none'
                  aria-label='Tìm kiếm sản phẩm'
                  type='submit'
                >
                  <ArrowRightIcon size={16} aria-hidden='true' />
                </button>
              </form>
            </div>

            <div className='flex shrink-0 items-center gap-2 sm:gap-5'>
              <Notification />

              <button
                type='button'
                onClick={openCartDrawer}
                aria-label='Mở giỏ hàng'
                className='border-rule bg-paper-2 hover:border-ink relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border px-2 text-sm font-medium transition-colors sm:px-3'
              >
                <LuShoppingCart className='text-ink text-base' />
                <span className='font-mono-spec bg-signal text-accent-ink rounded-control px-1.5 py-0.5 text-xs font-medium'>
                  {cartItemCount}
                </span>
              </button>

              {isSignedIn ? (
                <UserMenu
                  isOpen={isUserMenuOpen}
                  onOpenChange={setUserMenuOpen}
                  currentUser={currentUser}
                  clerkUser={clerkUser}
                  onProfile={navigateToProfile}
                  onOrders={navigateToOrders}
                  onLogout={handleLogout}
                />
              ) : (
                <Button asChild variant='outline' size='sm'>
                  <Link href='/sign-in' aria-label='Đăng nhập'>
                    <LogInIcon className='h-4 w-4' />
                    <span className='hidden sm:inline'>Đăng nhập</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </Container>
        <MenuBar />
      </header>

      {isSearchOverlayOpen && (
        <SearchOverlay
          isSearching={isSearching}
          products={searchProducts}
          onProductClick={navigateToProduct}
        />
      )}

      <CartDrawer />
    </>
  )
}

interface UserMenuProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  currentUser: ReturnType<
    typeof import('@/hooks/useCurrentUser').useCurrentUser
  >['currentUser']
  clerkUser: ReturnType<
    typeof import('@/providers/AuthProvider').useAuth
  >['user']
  onProfile: () => void
  onOrders: () => void
  onLogout: () => void
}

function UserMenu({
  isOpen,
  onOpenChange,
  currentUser,
  clerkUser,
  onProfile,
  onOrders,
  onLogout
}: UserMenuProps) {
  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          className='hover:bg-paper-2 flex cursor-pointer items-center gap-2.5 rounded-control px-2 py-1 text-left transition-colors'
        >
          <Avatar className='h-8 w-8 rounded-control'>
            <AvatarImage
              src={currentUser?.avatar || clerkUser?.imageUrl || undefined}
            />
            <AvatarFallback className='bg-chrome text-on-chrome rounded-control text-xs font-semibold'>
              NC
            </AvatarFallback>
          </Avatar>
          <div className='hidden text-xs leading-tight sm:block'>
            <span className='text-muted-ink block'>Tài khoản</span>
            <b className='text-ink font-semibold'>
              {currentUser?.buyer?.name || clerkUser?.fullName || 'Khách'}
            </b>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-44 rounded-control'>
        <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onProfile} className='cursor-pointer'>
            Hồ sơ cá nhân
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onOrders} className='cursor-pointer'>
            Đơn hàng đã đặt
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className='text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer font-medium'
              onSelect={(event) => event.preventDefault()}
            >
              Đăng xuất
            </DropdownMenuItem>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Bạn có chắc chắn muốn đăng xuất?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Bạn sẽ cần phải đăng nhập lại trước khi tiếp tục đặt hàng.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => onOpenChange(false)}>
                Hủy
              </AlertDialogCancel>
              <AlertDialogAction onClick={onLogout}>
                Đăng xuất
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface SearchOverlayProps {
  isSearching: boolean
  products: Array<{
    id: number
    slug?: string
    name?: string
    thumbnail_url?: string | null
  }>
  onProductClick: (slug: string) => void
}

function SearchOverlay({
  isSearching,
  products,
  onProductClick
}: SearchOverlayProps) {
  return (
    <>
      <div className='bg-ink/60 fixed inset-0 top-[104px] z-40' />
      <div className='border-ink bg-paper fixed top-16 left-1/2 z-[51] max-h-80 w-[min(92vw,36rem)] -translate-x-1/2 overflow-y-auto rounded-control border p-2 text-sm'>
        {isSearching && (
          <div className='text-muted-ink px-3 py-4 text-center'>
            Đang tìm kiếm...
          </div>
        )}
        {!isSearching && products.length > 0
          ? products.map((prod) => (
              <div
                key={prod.id}
                className='hover:bg-paper-2 flex cursor-pointer items-center gap-3 rounded-control px-3 py-2 transition-colors'
                onMouseDown={() => onProductClick(prod.slug || String(prod.id))}
              >
                <Image
                  src={prod.thumbnail_url || DEFAULT_IMAGE_URL}
                  alt={prod.name || ''}
                  width={40}
                  height={40}
                  className='border-rule h-10 w-10 rounded-control border object-cover'
                />
                <span className='text-ink font-medium'>{prod.name}</span>
              </div>
            ))
          : !isSearching && (
              <div className='text-muted-ink px-3 py-4 text-center'>
                Không tìm thấy sản phẩm phù hợp.
              </div>
            )}
      </div>
    </>
  )
}
