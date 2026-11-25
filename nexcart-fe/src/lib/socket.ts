import { io, Socket } from 'socket.io-client'

import envConfig from '@/config'

let notificationSocket: Socket | null = null
let chatSocket: Socket | null = null

function getSocketBaseUrl(): string {
  const raw =
    envConfig.NEXT_PUBLIC_SOCKET_URL ||
    envConfig.NEXT_PUBLIC_API_ENDPOINT ||
    'http://localhost:3001'
  return raw.replace(/\/+$/, '')
}

export const getNotificationSocket = (token?: string | null): Socket => {
  if (!notificationSocket) {
    notificationSocket = io(`${getSocketBaseUrl()}/notifications`, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
      query: token ? { token } : undefined
    })
  } else if (token) {
    notificationSocket.auth = { token }
  }
  return notificationSocket
}

export const disconnectNotificationSocket = (): void => {
  if (notificationSocket) {
    notificationSocket.disconnect()
    notificationSocket = null
  }
}

export const getChatSocket = (token?: string | null): Socket => {
  if (!chatSocket) {
    chatSocket = io(`${getSocketBaseUrl()}/chat`, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
      query: token ? { token } : undefined
    })
  } else if (token) {
    chatSocket.auth = { token }
  }
  return chatSocket
}

export const disconnectChatSocket = (): void => {
  if (chatSocket) {
    chatSocket.disconnect()
    chatSocket = null
  }
}
