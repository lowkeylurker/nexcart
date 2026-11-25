'use client'

import { useQuery } from '@tanstack/react-query'

import { getAddressesApi } from '@/features/address/address.service'
import { useApiClient } from '@/lib/api-client'
import { useAuth } from '@/providers/AuthProvider'
import { AccountStatus } from '@/types/enums/account'
import { Role } from '@/types/enums/role'
import type { Address } from '@/types/entities/address'
import type { User } from '@/types/entities/user'

interface ApiBuyerProfile {
  user: {
    id: string
    email: string
    name: string
    avatar: string | null
    role?: string
  }
  phone: string | null
  defaultAddress: {
    id: number
    street: string
    city: string
    postalCode: string
    isDefault: boolean
  } | null
}

function mapProfileToUser(
  raw: ApiBuyerProfile | User,
  addresses: Address[]
): User {
  if ('user' in raw && raw.user) {
    const fallbackAddresses: Address[] =
      addresses.length > 0
        ? addresses
        : raw.defaultAddress
          ? [
              {
                id: raw.defaultAddress.id,
                address: raw.defaultAddress.street,
                province_id: 202,
                district_id: 1442,
                ward_code: raw.defaultAddress.postalCode || '20101',
                is_default: raw.defaultAddress.isDefault,
                isDefault: raw.defaultAddress.isDefault
              }
            ]
          : []

    return {
      id: raw.user.id,
      email: raw.user.email,
      avatar: raw.user.avatar || '',
      role: (raw.user.role as Role) || Role.BUYER,
      phone: raw.phone || undefined,
      status: AccountStatus.ACTIVE,
      created_at: new Date(),
      updated_at: new Date(),
      buyer: {
        id: raw.user.id,
        name: raw.user.name || raw.user.email,
        addresses: fallbackAddresses
      }
    }
  }

  return raw as User
}

/**
 * Hook to get the current user profile from the backend.
 * Uses custom AuthProvider for authentication and fetches user data from the API.
 */
export function useCurrentUser() {
  const { isSignedIn, isLoaded: isAuthLoaded } = useAuth()
  const api = useApiClient()

  const {
    data: user,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const [profile, addresses] = await Promise.all([
        api.get<ApiBuyerProfile | User>('/users/profile'),
        getAddressesApi().catch(() => [] as Address[])
      ])
      return mapProfileToUser(profile, addresses)
    },
    enabled: isSignedIn === true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false
  })

  return {
    currentUser: user,
    isLoading: !isAuthLoaded || isLoading,
    isSignedIn,
    error,
    refetch
  }
}

/**
 * Hook to update the current user profile.
 */
export function useUpdateUser() {
  const api = useApiClient()
  const { refetch } = useCurrentUser()

  const updateUser = async (data: Partial<User> | FormData) => {
    const result = await api.put<User>('/users/profile', data)
    await refetch()
    return result
  }

  const uploadAvatar = async (data: FormData) => {
    const result = await api.post<User>('/users/upload-avatar', data)
    await refetch()
    return result
  }

  return { updateUser, uploadAvatar }
}
