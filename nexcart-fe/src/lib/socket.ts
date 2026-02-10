import { io, Socket } from 'socket.io-client'

import envConfig from '@/config'

let notificationSocket: Socket | null = null
let chatSocket: Socket | null = null

export const getNotificationSocket = (): Socket => {
  if (!notificationSocket) {
    notificationSocket = io(
      `${envConfig.NEXT_PUBLIC_SOCKET_URL}/notifications` ||
        'http://localhost:4000/notifications',
      {
        withCredentials: true,
        transports: ['websocket']
      }
    )
  }
  return notificationSocket
}

export const getChatSocket = (): Socket => {
  if (!chatSocket) {
    chatSocket = io(
      `${envConfig.NEXT_PUBLIC_SOCKET_URL}/chat` ||
        'http://localhost:4000/chat',
      {
        withCredentials: true,
        transports: ['websocket', 'polling']
      }
    )
  }
  return chatSocket
}

export const disconnectChatSocket = (): void => {
  if (chatSocket?.connected) {
    chatSocket.disconnect()
  }
  chatSocket = null
}
