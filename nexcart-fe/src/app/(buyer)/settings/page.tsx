'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Bell, Globe, Lock, Moon, Sun, Monitor } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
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

// Password change schema
const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Mật khẩu phải chứa chữ hoa, chữ thường và số'
      ),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới')
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword']
  })

type PasswordFormValues = z.infer<typeof passwordSchema>

// Notification settings type
interface NotificationSettings {
  emailOrders: boolean
  emailPromotions: boolean
  pushChat: boolean
  pushDelivery: boolean
  marketingEmails: boolean
}

export default function SettingsPage() {
  const { currentUser } = useCurrentUser()
  const { theme, setTheme } = useTheme()
  const [language, setLanguage] = useState('vi')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [notifications, setNotifications] = useState<NotificationSettings>({
    emailOrders: true,
    emailPromotions: true,
    pushChat: true,
    pushDelivery: true,
    marketingEmails: false
  })

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
  })

  const handlePasswordSubmit = async (values: PasswordFormValues) => {
    setIsChangingPassword(true)
    try {
      // TODO: Call API to change password
      // await changePasswordApi(values)
      await new Promise((resolve) => setTimeout(resolve, 1000))
      toast.success('Đổi mật khẩu thành công!')
      passwordForm.reset()
    } catch (error) {
      toast.error('Đổi mật khẩu thất bại. Vui lòng kiểm tra lại.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleNotificationChange = (
    key: keyof NotificationSettings,
    value: boolean
  ) => {
    setNotifications((prev) => ({ ...prev, [key]: value }))
    // TODO: Save to backend
    toast.success('Đã lưu cài đặt thông báo')
  }

  return (
    <Container className='py-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-gray-900 dark:text-white'>
            Cài đặt
          </h1>
          <p className='text-gray-500 dark:text-gray-400'>
            Quản lý cài đặt tài khoản và tùy chọn của bạn
          </p>
        </div>

        <Tabs defaultValue='general' className='space-y-6'>
          <TabsList className='grid w-full grid-cols-3'>
            <TabsTrigger value='general' className='gap-2'>
              <Globe className='h-4 w-4' />
              <span className='hidden sm:inline'>Chung</span>
            </TabsTrigger>
            <TabsTrigger value='notifications' className='gap-2'>
              <Bell className='h-4 w-4' />
              <span className='hidden sm:inline'>Thông báo</span>
            </TabsTrigger>
            <TabsTrigger value='security' className='gap-2'>
              <Lock className='h-4 w-4' />
              <span className='hidden sm:inline'>Bảo mật</span>
            </TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value='general'>
            <Card>
              <CardHeader>
                <CardTitle>Cài đặt chung</CardTitle>
                <CardDescription>
                  Tùy chỉnh giao diện và ngôn ngữ
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Theme */}
                <div className='space-y-2'>
                  <label className='text-sm font-medium'>Giao diện</label>
                  <div className='flex gap-2'>
                    <Button
                      variant={theme === 'light' ? 'default' : 'outline'}
                      size='sm'
                      onClick={() => setTheme('light')}
                      className='gap-2'
                    >
                      <Sun className='h-4 w-4' />
                      Sáng
                    </Button>
                    <Button
                      variant={theme === 'dark' ? 'default' : 'outline'}
                      size='sm'
                      onClick={() => setTheme('dark')}
                      className='gap-2'
                    >
                      <Moon className='h-4 w-4' />
                      Tối
                    </Button>
                    <Button
                      variant={theme === 'system' ? 'default' : 'outline'}
                      size='sm'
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
                  <p className='text-xs text-gray-500'>
                    Ngôn ngữ hiển thị trên toàn bộ ứng dụng
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value='notifications'>
            <Card>
              <CardHeader>
                <CardTitle>Cài đặt thông báo</CardTitle>
                <CardDescription>
                  Quản lý cách bạn nhận thông báo từ NexCart
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Email Notifications */}
                <div>
                  <h3 className='mb-4 text-sm font-medium'>Thông báo Email</h3>
                  <div className='space-y-4'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>Cập nhật đơn hàng</p>
                        <p className='text-sm text-gray-500'>
                          Nhận email khi có cập nhật về đơn hàng
                        </p>
                      </div>
                      <Switch
                        checked={notifications.emailOrders}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('emailOrders', checked)
                        }
                      />
                    </div>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>Khuyến mãi & Ưu đãi</p>
                        <p className='text-sm text-gray-500'>
                          Nhận email về các chương trình khuyến mãi
                        </p>
                      </div>
                      <Switch
                        checked={notifications.emailPromotions}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('emailPromotions', checked)
                        }
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Push Notifications */}
                <div>
                  <h3 className='mb-4 text-sm font-medium'>Thông báo đẩy</h3>
                  <div className='space-y-4'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>Tin nhắn chat</p>
                        <p className='text-sm text-gray-500'>
                          Nhận thông báo khi có tin nhắn mới
                        </p>
                      </div>
                      <Switch
                        checked={notifications.pushChat}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('pushChat', checked)
                        }
                      />
                    </div>
                    <div className='flex items-center justify-between'>
                      <div>
                        <p className='font-medium'>Cập nhật giao hàng</p>
                        <p className='text-sm text-gray-500'>
                          Nhận thông báo khi đơn hàng được cập nhật
                        </p>
                      </div>
                      <Switch
                        checked={notifications.pushDelivery}
                        onCheckedChange={(checked) =>
                          handleNotificationChange('pushDelivery', checked)
                        }
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Marketing */}
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='font-medium'>Email marketing</p>
                    <p className='text-sm text-gray-500'>
                      Nhận email về sản phẩm mới và tin tức từ NexCart
                    </p>
                  </div>
                  <Switch
                    checked={notifications.marketingEmails}
                    onCheckedChange={(checked) =>
                      handleNotificationChange('marketingEmails', checked)
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value='security'>
            <Card>
              <CardHeader>
                <CardTitle>Đổi mật khẩu</CardTitle>
                <CardDescription>
                  Cập nhật mật khẩu để bảo vệ tài khoản của bạn
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...passwordForm}>
                  <form
                    onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
                    className='space-y-4'
                  >
                    <FormField
                      control={passwordForm.control}
                      name='currentPassword'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mật khẩu hiện tại</FormLabel>
                          <FormControl>
                            <Input
                              type='password'
                              placeholder='Nhập mật khẩu hiện tại'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={passwordForm.control}
                      name='newPassword'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mật khẩu mới</FormLabel>
                          <FormControl>
                            <Input
                              type='password'
                              placeholder='Nhập mật khẩu mới'
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường và số
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={passwordForm.control}
                      name='confirmPassword'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Xác nhận mật khẩu mới</FormLabel>
                          <FormControl>
                            <Input
                              type='password'
                              placeholder='Nhập lại mật khẩu mới'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type='submit' disabled={isChangingPassword}>
                      {isChangingPassword ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Account Info */}
            <Card className='mt-6'>
              <CardHeader>
                <CardTitle>Thông tin tài khoản</CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Email</span>
                  <span className='font-medium'>
                    {currentUser?.email || 'Chưa cập nhật'}
                  </span>
                </div>
                <Separator />
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Số điện thoại</span>
                  <span className='font-medium'>
                    {currentUser?.phone || 'Chưa cập nhật'}
                  </span>
                </div>
                <Separator />
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Tài khoản tạo ngày</span>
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
