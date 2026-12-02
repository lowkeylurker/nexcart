'use client'

import { useUser, useSession, useClerk } from '@clerk/nextjs'
import {
  createContext,
  useContext,
  ReactNode,
  useMemo,
  useCallback,
  useEffect
} from 'react'

import { registerBuyerTokenGetter } from '@/lib/http'

export interface AuthUser {
  id: string
  email: string | null
  firstName: string | null
  lastName: string | null
  fullName: string | null
  imageUrl: string | null
  username: string | null
}

export interface AuthContextType {
  // Auth state
  isSignedIn: boolean
  isLoaded: boolean
  user: AuthUser | null

  // Token management
  getToken: () => Promise<string | null>

  // Auth actions
  signOut: () => Promise<void>
  openSignIn: () => void
  openSignUp: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

/**
 * Custom AuthProvider that wraps Clerk functionality
 * Provides a clean API for auth state and actions without exposing Clerk internals
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const { user: clerkUser, isSignedIn, isLoaded } = useUser()
  const { session } = useSession()
  const userId = clerkUser?.id
  const getToken = useCallback(async () => {
    if (!session || session.user.id !== userId) return null
    return session.getToken()
  }, [session, userId])
  const clerk = useClerk()

  useEffect(() => {
    registerBuyerTokenGetter(getToken)
  }, [getToken])

  // Map Clerk user to our AuthUser type
  const user = useMemo<AuthUser | null>(() => {
    if (!clerkUser) return null
    return {
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      fullName: clerkUser.fullName,
      imageUrl: clerkUser.imageUrl,
      username: clerkUser.username
    }
  }, [clerkUser])

  const signOut = useCallback(async () => {
    await clerk.signOut()
  }, [clerk])

  const openSignIn = useCallback(() => {
    clerk.openSignIn()
  }, [clerk])

  const openSignUp = useCallback(() => {
    clerk.openSignUp()
  }, [clerk])

  const value = useMemo<AuthContextType>(
    () => ({
      isSignedIn: isSignedIn ?? false,
      isLoaded,
      user,
      getToken,
      signOut,
      openSignIn,
      openSignUp
    }),
    [isSignedIn, isLoaded, user, getToken, signOut, openSignIn, openSignUp]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Custom hook to access auth state and actions
 * Replaces @clerk/nextjs hooks: useUser, useAuth, useClerk
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

/**
 * Shorthand hook for checking if user is signed in
 */
export function useIsSignedIn(): boolean {
  const { isSignedIn } = useAuth()
  return isSignedIn
}
