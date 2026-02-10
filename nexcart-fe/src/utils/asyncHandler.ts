import { HttpError } from '@/lib/http'
import { useCartStore } from '@/stores'

export const asyncHandler = async <T>(promise: Promise<T>) => {
  try {
    return await promise
  } catch (err) {
    if (err instanceof HttpError && err.status === 401) {
      // Clear cart on auth errors
      // Note: Clerk handles auth state, so we just clear local state
      useCartStore.getState().clearLocalCart()
      // Redirect to sign-in will be handled by Clerk middleware
    }
    return Promise.reject(err)
  }
}
