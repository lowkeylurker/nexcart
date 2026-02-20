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
import { Badge } from '@/components/ui/badge'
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
 * BuyerHeader Component
 * Refactored to use Container/Presentation pattern
 * All logic extracted to useNavigation hook
 */
export default function BuyerHeader() {
  const {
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
  } = useNavigation()

  const { openCartDrawer } = useUIStore()

  return (
    <>
      <div className='bg-background fixed top-0 left-0 z-50 w-full'>
        <div className='container mx-auto'>
          <div className='flex items-center justify-between'>
            {/* Logo */}
            <div
              className='text-mainColor1-600 cursor-pointer text-4xl font-medium transition-transform hover:scale-105 hover:duration-500'
              onClick={navigateToHome}
            >
              <Image
                src='/mainlogo.png'
                alt='NexCart Logo'
                width={80}
                height={80}
                className='aspect-video w-32 object-cover'
              />
            </div>

            {/* Search Bar */}
            <div className='flex-1'>
              <form
                onSubmit={handleSearchSubmit}
                className='relative mx-auto w-[80%]'
              >
                <Input
                  className='peer placeholder:text-mainColor1-100 border-mainColor1-800 text-mainColor1-600 w-full flex-1 rounded-full ps-9 pe-9 placeholder:text-sm hover:border-[2px] focus:border-[2px]'
                  placeholder='Bạn cần tìm gì?'
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  onChange={handleSearchChange}
                  ref={inputRef}
                />
                <div className='text-mainColor1-600/80 pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3 peer-disabled:opacity-50'>
                  <SearchIcon size={16} />
                </div>
                <button
                  className='text-mainColor1-600/80 hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-md transition-[color,box-shadow] outline-none focus:z-10 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'
                  aria-label='Submit search'
                  type='submit'
                >
                  <ArrowRightIcon size={16} aria-hidden='true' />
                </button>
              </form>
            </div>

            {/* Right Actions */}
            <div className='flex items-center gap-10'>
              <Notification />

              {/* Cart Button */}
              <div
                className='relative cursor-pointer transition-transform hover:scale-105 hover:duration-300 hover:ease-out'
                onClick={openCartDrawer}
              >
                <LuShoppingCart className='text-mainColor1-600 text-xl' />
                <Badge className='bg-mainColor1-600 absolute -top-3 -right-3 h-2 w-2 rounded-full p-2 text-center'>
                  {cartItemCount}
                </Badge>
              </div>

              {/* User Menu or Sign In */}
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
                <Link href='/sign-in'>
                  <div className='text-mainColor1-600 flex cursor-pointer items-center gap-2 transition-transform hover:scale-105 hover:duration-300 hover:ease-out'>
                    <LogInIcon />
                    Đăng nhập
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
        <MenuBar />
      </div>

      {/* Search Overlay */}
      {isSearchOverlayOpen && (
        <SearchOverlay
          isSearching={isSearching}
          products={searchProducts}
          onProductClick={navigateToProduct}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer />
    </>
  )
}

// -----------------------------
// Sub-components
// -----------------------------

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
        <div className='flex cursor-pointer items-center gap-3'>
          <Avatar>
            <AvatarImage src={currentUser?.avatar || clerkUser?.imageUrl || undefined} />
            <AvatarFallback>LV</AvatarFallback>
          </Avatar>
          <div className='text-sm text-gray-500'>
            Xin chào, <br />
            <b className='text-accent-foreground'>
              {currentUser?.buyer?.name || clerkUser?.fullName || 'Ẩn danh'}
            </b>
          </div>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-40'>
        <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onProfile} className='cursor-pointer'>
            Hồ sơ
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onOrders} className='cursor-pointer'>
            Đơn hàng
          </DropdownMenuItem>
          <DropdownMenuItem>Cài đặt</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className='cursor-pointer font-medium text-red-600 hover:bg-red-100 hover:text-red-600'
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
                Bạn sẽ cần phải đăng nhập lại trước khi truy cập vào hệ thống.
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
  products: Array<{ id: number; name?: string; thumbnail_url?: string | null }>
  onProductClick: (productId: number) => void
}

function SearchOverlay({
  isSearching,
  products,
  onProductClick
}: SearchOverlayProps) {
  return (
    <>
      <div className='fixed top-20 z-50 h-[100vh] w-[100vw] bg-black opacity-80' />
      <div
        className='fixed top-16 left-[18%] z-[51] h-fit w-[53%] rounded-sm bg-white p-1 text-center text-sm opacity-100 shadow-xl'
        style={{ boxShadow: 'rgba(0, 0, 0, 0.28) 0px 6px 12px 0px' }}
      >
        {isSearching && 'Đang tìm kiếm...'}
        {!isSearching && products.length > 0
          ? products.map((prod) => (
              <div
                key={prod.id}
                className='my-1 flex cursor-pointer items-center gap-4 rounded-sm px-1 py-2 hover:bg-gray-100'
                onMouseDown={() => onProductClick(prod.id)}
              >
                <Image
                  src={prod.thumbnail_url || DEFAULT_IMAGE_URL}
                  alt={prod.name || ''}
                  width={40}
                  height={40}
                />
                <span className='text-sm'>{prod.name}</span>
              </div>
            ))
          : !isSearching && 'Không có kết quả.'}
      </div>
    </>
  )
}
