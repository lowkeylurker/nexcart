'use client'

import { Bell, Globe, Lock, Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import http from '@/lib/http'

interface NotificationSettings {
  email: boolean
  push: boolean
  promotional: boolean
}

export default function SettingsPage() {
  const { currentUser, isSignedIn } = useCurrentUser()
  const { theme, setTheme } = useTheme()
  const [language, setLanguage] = useState('vi')
  const [notifications, setNotifications] = useState<NotificationSettings>({
    email: true,
    push: true,
    promotional: false
  })

  const handleNotificationChange = async (
    key: keyof NotificationSettings,
    value: boolean
  ) => {
    const nextState = { ...notifications, [key]: value }
    setNotifications(nextState)

    if (!isSignedIn) {
      toast.info('Vui lòng đăng nhập để lưu tùy chọn thông báo')
      return
    }

    try {
      await http.patch(
        '/users/profile/settings',
        { notification_preferences: nextState },
        { credentials: 'include' }
      )
      toast.success('Đã lưu cài đặt thông báo')
    } catch {
      toast.error('Không thể lưu cài đặt thông báo')
    }
  }

  return (
    <Container className='py-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-ink'>
            Cài đặt
          </h1>
          <p className='text-muted-ink dark:text-muted-ink'>
            Quản lý cài đặt tài khoản và tùy chọn của bạn
          </p>
        </div>

        <Tabs defaultValue='general' className='space-y-6'>
          <TabsList className='grid w-full grid-cols-3'>
            <TabsTrigger value='general' className='gap-1 px-1 text-xs sm:gap-2 sm:text-sm'>
              <Globe className='h-4 w-4' />
              <span>Chung</span>
            </TabsTrigger>
            <TabsTrigger value='notifications' className='gap-1 px-1 text-xs sm:gap-2 sm:text-sm'>
              <Bell className='h-4 w-4' />
              <span>Thông báo</span>
            </TabsTrigger>
            <TabsTrigger value='security' className='gap-1 px-1 text-xs sm:gap-2 sm:text-sm'>
              <Lock className='h-4 w-4' />
              <span>Bảo mật</span>
            </TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value='general'>
            <Card className='gap-4 py-5'>
              <CardHeader className='px-4 sm:px-6'>
                <CardTitle>Cài đặt chung</CardTitle>
                <CardDescription>
                  Tùy chỉnh giao diện và ngôn ngữ
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-6 px-4 sm:px-6'>
                {/* Theme */}
                <div className='space-y-2'>
                  <label className='text-sm font-medium'>Giao diện</label>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      variant={theme === 'light' ? 'default' : 'outline'}
                      size='sm'
                      aria-pressed={theme === 'light'}
                      onClick={() => setTheme('light')}
                      className='gap-2'
                    >
                      <Sun className='h-4 w-4' />
                      Sáng
                    </Button>
                    <Button
                      variant={theme === 'dark' ? 'default' : 'outline'}
                      size='sm'
                      aria-pressed={theme === 'dark'}
                      onClick={() => setTheme('dark')}
                      className='gap-2'
                    >
                      <Moon className='h-4 w-4' />
                      Tối
                    </Button>
                    <Button
                      variant={theme === 'system' ? 'default' : 'outline'}
                      size='sm'
                      aria-pressed={theme === 'system'}
                      onClick={() => setTheme('system')}
                      className='gap-2'
                    >
                      <Monitor className='h-4 w-4' />
                      Hệ thống
                    </Button>
                  </div>
                </div>

                <Separator />

                {/* Language */}
                <div className='space-y-2'>
                  <label className='text-sm font-medium'>Ngôn ngữ</label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className='w-[200px]'>
                      <SelectValue placeholder='Chọn ngôn ngữ' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='vi'>🇻🇳 Tiếng Việt</SelectItem>
                      <SelectItem value='en'>🇺🇸 English</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className='text-xs text-muted-ink'>
                    Ngôn ngữ hiển thị trên toàn bộ ứng dụng
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value='notifications'>
            <Card className='gap-4 py-5'>
              <CardHeader className='px-4 sm:px-6'>
                <CardTitle>Cài đặt thông báo</CardTitle>
                <CardDescription>
                  Quản lý cách bạn nhận thông báo từ NexCart
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-6 px-4 sm:px-6'>
                <div>
                  <h3 className='mb-4 text-sm font-medium'>Thông báo Email</h3>
                  <div className='space-y-4'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>Cập nhật đơn hàng</p>
                        <p className='text-sm text-muted-ink'>
                          Nhận email khi có cập nhật về đơn hàng
                        </p>
                      </div>
                      <Switch
                        checked={notifications.email}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('email', checked)
                        }
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className='mb-4 text-sm font-medium'>Thông báo đẩy</h3>
                  <div className='space-y-4'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>
                          Tin nhắn &amp; cập nhật giao hàng
                        </p>
                        <p className='text-sm text-muted-ink'>
                          Nhận thông báo thời gian thực khi có tin nhắn hoặc đơn
                          được giao
                        </p>
                      </div>
                      <Switch
                        checked={notifications.push}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('push', checked)
                        }
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                <div className='flex items-center justify-between'>
                  <div>
                    <p className='font-medium'>Khuyến mãi &amp; sản phẩm mới</p>
                    <p className='text-sm text-muted-ink'>
                      Nhận thông tin về vợt mới và ưu đãi từ NexCart Badminton
                    </p>
                  </div>
                  <Switch
                    checked={notifications.promotional}
                    onCheckedChange={(checked) =>
                      handleNotificationChange('promotional', checked)
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='security'>
            <Card className='gap-4 py-5'>
              <CardHeader className='px-4 sm:px-6'>
                <CardTitle>Bảo mật tài khoản</CardTitle>
                <CardDescription>
                  Quản lý mật khẩu và phiên đăng nhập thông qua Clerk
                </CardDescription>
              </CardHeader>
              <CardContent className='px-4 sm:px-6'>
                <p className='text-muted-foreground text-sm'>
                  Tài khoản của bạn được xác thực tập trung qua Clerk. Vui lòng
                  sử dụng tùy chọn đổi mật khẩu / khôi phục tài khoản trên trang
                  đăng nhập Clerk khi cần cập nhật mật khẩu.
                </p>
              </CardContent>
            </Card>

            {/* Account Info */}
            <Card className='mt-6'>
              <CardHeader className='px-4 sm:px-6'>
                <CardTitle>Thông tin tài khoản</CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex justify-between'>
                  <span className='text-muted-ink'>Email</span>
                  <span className='font-medium'>
                    {currentUser?.email || 'Chưa cập nhật'}
                  </span>
                </div>
                <Separator />
                <div className='flex justify-between'>
                  <span className='text-muted-ink'>Số điện thoại</span>
                  <span className='font-medium'>
                    {currentUser?.phone || 'Chưa cập nhật'}
                  </span>
                </div>
                <Separator />
                <div className='flex justify-between'>
                  <span className='text-muted-ink'>Tài khoản tạo ngày</span>
                  <span className='font-medium'>
                    {currentUser?.created_at
                      ? new Date(currentUser.created_at).toLocaleDateString(
                          'vi-VN'
                        )
                      : 'N/A'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Container>
  )
}
