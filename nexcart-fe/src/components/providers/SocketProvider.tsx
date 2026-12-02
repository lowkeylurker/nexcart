'use client'

import {
  Dispatch,
  ReactNode,
  SetStateAction,
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'
import { Socket } from 'socket.io-client'

import {
  disconnectNotificationSocket,
  getNotificationSocket
} from '@/lib/socket'
import { useAuth } from '@/providers/AuthProvider'

type SocketContextType = {
  notificationSocket: Socket | null
  setNotificationSocket: Dispatch<SetStateAction<Socket | null>>
}

const SocketContext = createContext<SocketContextType | undefined>(undefined)

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [notificationSocket, setNotificationSocket] = useState<Socket | null>(
    null
  )
  const { isSignedIn, getToken } = useAuth()

  useEffect(() => {
    if (!isSignedIn) {
      disconnectNotificationSocket()
      setNotificationSocket(null)
      return
    }

    let cancelled = false
    let activeSocket: Socket | null = null

    getToken()
      .then((token) => {
        if (cancelled || !token) return
        const s = getNotificationSocket(token)
        activeSocket = s
        setNotificationSocket(s)
      })
      .catch(() => {
        // Ignore transient token errors
      })

    return () => {
      cancelled = true
      if (activeSocket) {
        activeSocket.disconnect()
      }
      disconnectNotificationSocket()
      setNotificationSocket(null)
    }
  }, [isSignedIn, getToken])

  return (
    <SocketContext.Provider
      value={{ notificationSocket, setNotificationSocket }}
    >
      {children}
    </SocketContext.Provider>
  )
}

export const useSocketContext = (): SocketContextType => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider')
  }
  return context
}
