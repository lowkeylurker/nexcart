/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { format } from 'date-fns'
import { BellRing, MoreHorizontalIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { useSocketContext } from '@/components/providers/socket-provider'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  useMarkNotificationRead,
  useNotifications
} from '@/hooks/useNotifications'
import { Notification as NotificationEntity } from '@/types/entities/notification'
import { NotificationType } from '@/types/enums/notification-type'
import {
  categorizeDate,
  mapNotificationTypeToTitle,
  mapNotificationTypeToToastInfo
} from '@/utils/helpers'

export type SocketPayload = {
  message?: string
  content?: string
  title?: string
  userId: string
  type: NotificationType
}

export default function Notification() {
  const [hasNewNotification, setHasNewNotification] = useState(false)
  const { data: currentNotificationList, refetch } = useNotifications()
  const markNotificationRead = useMarkNotificationRead()
  const { notificationSocket } = useSocketContext()

  const MAP_DATE_TYPE = ['Hôm nay', 'Hôm qua', 'Trước đó']

  useEffect(() => {
    if (notificationSocket) {
      notificationSocket.on(
        'server:new_notification',
        (payload: SocketPayload) => {
          setHasNewNotification(true)
          refetch()
          toast.info(
            payload.title ||
              payload.message ||
              mapNotificationTypeToToastInfo(payload.type) ||
              'Bạn có thông báo mới',
            {
              position: 'top-center',
              richColors: true
            }
          )
        }
      )

      return () => {
        notificationSocket.off('server:new_notification')
        notificationSocket.off('connect_error')
      }
    }
  }, [notificationSocket])

  const handleUnshowBadge = () => {
    setHasNewNotification(false)
  }

  const filterNotificationsByDate = (dateType = 0) => {
    return currentNotificationList?.filter(
      (notification: NotificationEntity) => {
        const rawDate = notification.createdAt ?? notification.created_at
        if (!rawDate) return dateType === 0
        return categorizeDate(new Date(rawDate)) === dateType
      }
    )
  }

  return (
    <Popover>
      <PopoverTrigger>
        <div
          className='relative cursor-pointer transition-all hover:scale-105 hover:duration-300 hover:ease-out'
          onClick={handleUnshowBadge}
        >
          <BellRing className='text-mainColor1-600 text-xl' />
          {hasNewNotification && (
            <div className='bg-mainColor2-800 absolute -top-2 -right-2 h-2.5 w-2.5 rounded-full text-center'></div>
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className='w-96'>
        <ScrollArea className='max-h-[90vh]'>
          <div className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div className='text-2xl font-bold'>Thông báo</div>
              <MoreHorizontalIcon />
            </div>
            <div className='space-y-8'>
              {MAP_DATE_TYPE.map((key, index) => (
                <div key={key} className='space-y-4'>
                  <div className='flex items-center justify-between'>
                    <div>{key}</div>
                    {index === 0 && (
                      <Button variant='link' className=''>
                        Xem tất cả
                      </Button>
                    )}
                  </div>
                  <div className='space-y-4'>
                    {!currentNotificationList ||
                    currentNotificationList.length === 0 ||
                    !filterNotificationsByDate(index) ||
                    filterNotificationsByDate(index)?.length === 0 ? (
                      <p className='text-muted-foreground text-sm'>
                        Không có thông báo mới.
                      </p>
                    ) : (
                      filterNotificationsByDate(index)?.map(
                        (notification: NotificationEntity) => {
                          const isUnread =
                            notification.isRead === false ||
                            (notification.isRead === undefined &&
                              !notification.read_at)
                          const createdRaw =
                            notification.createdAt ?? notification.created_at
                          const displayBody =
                            notification.message || notification.content || ''
                          const displayTitle =
                            notification.title ||
                            mapNotificationTypeToTitle(notification.type)

                          return (
                            <div
                              key={notification.id}
                              onClick={() => {
                                if (isUnread) {
                                  markNotificationRead.mutate(
                                    String(notification.id)
                                  )
                                }
                              }}
                              className='hover:bg-mainColor1-100/50 bg-mainColor1-100/20 flex cursor-pointer items-center gap-6 rounded-lg p-3 transition'
                            >
                              {isUnread && (
                                <div className='bg-mainColor1-800 relative -top-10 size-2.5 rounded-full'></div>
                              )}
                              <div className='flex-1'>
                                <h4 className='mb-2 text-base font-semibold'>
                                  {displayTitle}
                                </h4>

                                <p className='text-sm'>{displayBody}</p>
                                {createdRaw && (
                                  <p className='text-right text-xs text-gray-500 italic'>
                                    {format(
                                      new Date(createdRaw),
                                      "'Lúc' k:m:ss 'ngày' dd/MM/yyyy"
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        }
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Button className='mt-4 w-full bg-gray-600'>
              Xem các thông báo trước
            </Button>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
