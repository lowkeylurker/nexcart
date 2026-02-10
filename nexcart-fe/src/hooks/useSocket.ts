'use client'

import { useEffect, useCallback } from 'react'

import { useSocketContext } from '@/components/providers/socket-provider'

/**
 * Custom hook for subscribing to socket events
 * @param eventName - The name of the socket event to listen to
 * @param callback - The callback function to execute when the event is received
 */
export function useSocketEvent<T = unknown>(
  eventName: string,
  callback: (data: T) => void
) {
  const { notificationSocket } = useSocketContext()

  useEffect(() => {
    if (!notificationSocket) return

    notificationSocket.on(eventName, callback)

    return () => {
      notificationSocket.off(eventName, callback)
    }
  }, [notificationSocket, eventName, callback])
}

/**
 * Hook to emit events to the socket
 */
export function useSocketEmit() {
  const { notificationSocket } = useSocketContext()

  const emit = useCallback(
    <T = unknown>(eventName: string, data?: T) => {
      if (notificationSocket?.connected) {
        notificationSocket.emit(eventName, data)
      }
    },
    [notificationSocket]
  )

  return { emit, isConnected: notificationSocket?.connected ?? false }
}

/**
 * Hook for order-related socket events (for Seller Dashboard)
 */
export function useOrderSocketEvents(onNewOrder?: () => void) {
  const { notificationSocket } = useSocketContext()

  useEffect(() => {
    if (!notificationSocket) return

    const handleOrderCreated = () => {
      onNewOrder?.()
    }

    notificationSocket.on('order:created', handleOrderCreated)

    return () => {
      notificationSocket.off('order:created', handleOrderCreated)
    }
  }, [notificationSocket, onNewOrder])
}

/**
 * Hook for notification badge count
 */
export function useNotificationSocket() {
  const { notificationSocket } = useSocketContext()

  return {
    socket: notificationSocket,
    isConnected: notificationSocket?.connected ?? false
  }
}
