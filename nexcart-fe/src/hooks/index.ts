// Core hooks
export { useCurrentUser } from './useCurrentUser'
export {
  useProductDetails,
  useProducts,
  useProductsWithFilters
} from './useProducts'
export {
  useHasNewNotification,
  useMarkNotificationRead,
  useNotifications
} from './useNotifications'
export { useUpdateUser, useUploadAvatar } from './useUpdateUser'

// Cart & Navigation hooks
export { useCart } from './useCart'
export { useNavigation } from './useNavigation'
export { useCartDrawer } from './useCartDrawer'
export { useProductList } from './useProductList'

// Utility hooks
export { useDebounceFn } from './useDebounceFn'
export { useFileUpload } from './useFileUpload'
export { useImageUpload } from './useImageUpload'
export { useMinioUpload, useMinioDelete } from './useMinioUpload'
export { useIsMobile } from './useIsMobile'
export { usePagination } from './usePagination'
export { useSocket } from './useSocket'
export { useTimeCount } from './useTimeCount'
export { useAiChat } from './useAiChat'
export { useChat } from './useChat'
export {
  useNotificationSocket,
  useOrderSocketEvents,
  useSocketEmit,
  useSocketEvent
} from './useSocketEvents'
export { default as useTableHooks } from './useTableHooks'
export { useViewHistory } from './useViewHistory'
