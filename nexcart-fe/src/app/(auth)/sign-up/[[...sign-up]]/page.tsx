'use client'

import { useSignUp } from '@clerk/nextjs'
import { Eye, EyeOff, Loader2, Mail, Lock, User } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

export default function SignUpPage() {
  const { isLoaded, signUp, setActive } = useSignUp()
  const router = useRouter()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingVerification, setPendingVerification] = useState(false)
  const [code, setCode] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isLoaded || !signUp) return

    if (password !== confirmPassword) {
      setError('Mật khẩu không khớp')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await signUp.create({
        firstName,
        lastName,
        emailAddress: email,
        password
      })

      // Send email verification code
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      setPendingVerification(true)
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message: string }[] }
      const message =
        clerkError.errors?.[0]?.message || 'Đã xảy ra lỗi khi đăng ký'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    if (!isLoaded || !signUp) return

    setIsLoading(true)
    setError(null)

    try {
      const result = await signUp.attemptEmailAddressVerification({ code })

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId })
        router.push('/')
      } else {
        setError('Xác minh không hoàn tất. Vui lòng thử lại.')
      }
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message: string }[] }
      const message =
        clerkError.errors?.[0]?.message || 'Mã xác minh không hợp lệ'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOAuthSignUp = async (
    provider: 'oauth_google' | 'oauth_github'
  ) => {
    if (!isLoaded || !signUp) return

    try {
      await signUp.authenticateWithRedirect({
        strategy: provider,
        redirectUrl: '/sso-callback',
        redirectUrlComplete: '/'
      })
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message: string }[] }
      const message =
        clerkError.errors?.[0]?.message || 'Đã xảy ra lỗi khi đăng ký'
      setError(message)
    }
  }

  // Verification code input screen
  if (pendingVerification) {
    return (
      <Card className='w-full max-w-md shadow-lg'>
        <CardHeader className='space-y-1 text-center'>
          <div className='mb-4 flex justify-center'>
            <Image
              src='/mainlogo.png'
              alt='NexCart Logo'
              width={120}
              height={40}
              className='h-auto w-auto'
            />
          </div>
          <CardTitle className='text-2xl font-bold'>Xác minh email</CardTitle>
          <CardDescription>
            Nhập mã xác minh đã được gửi đến {email}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerify} className='space-y-4'>
            {error && (
              <div className='rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400'>
                {error}
              </div>
            )}

            <div className='space-y-2'>
              <Label htmlFor='code'>Mã xác minh</Label>
              <Input
                id='code'
                type='text'
                placeholder='123456'
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className='text-center text-lg tracking-widest'
                required
                disabled={isLoading}
                maxLength={6}
              />
            </div>

            <Button
              type='submit'
              className='bg-mainColor1-600 hover:bg-mainColor1-700 w-full'
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Đang xác minh...
                </>
              ) : (
                'Xác minh'
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className='flex justify-center'>
          <button
            type='button'
            onClick={() => setPendingVerification(false)}
            className='text-muted-foreground hover:text-foreground text-sm'
          >
            ← Quay lại
          </button>
        </CardFooter>
      </Card>
    )
  }

  // Sign up form
  return (
    <Card className='w-full max-w-md shadow-lg'>
      <CardHeader className='space-y-1 text-center'>
        <div className='mb-4 flex justify-center'>
          <Image
            src='/mainlogo.png'
            alt='NexCart Logo'
            width={120}
            height={40}
            className='h-auto w-auto'
          />
        </div>
        <CardTitle className='text-2xl font-bold'>Đăng ký</CardTitle>
        <CardDescription>Tạo tài khoản mới để bắt đầu mua sắm</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className='space-y-4'>
          {error && (
            <div className='rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400'>
              {error}
            </div>
          )}

          <div className='grid grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='firstName'>Họ</Label>
              <div className='relative'>
                <User className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                <Input
                  id='firstName'
                  type='text'
                  placeholder='Nguyễn'
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className='pl-9'
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='lastName'>Tên</Label>
              <div className='relative'>
                <User className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                <Input
                  id='lastName'
                  type='text'
                  placeholder='Văn A'
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className='pl-9'
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='email'>Email</Label>
            <div className='relative'>
              <Mail className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
              <Input
                id='email'
                type='email'
                placeholder='name@example.com'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className='pl-9'
                required
                disabled={isLoading}
              />
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='password'>Mật khẩu</Label>
            <div className='relative'>
              <Lock className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
              <Input
                id='password'
                type={showPassword ? 'text' : 'password'}
                placeholder='••••••••'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='pr-9 pl-9'
                required
                disabled={isLoading}
                minLength={8}
              />
              <button
                type='button'
                onClick={() => setShowPassword(!showPassword)}
                className='text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2'
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className='h-4 w-4' />
                ) : (
                  <Eye className='h-4 w-4' />
                )}
              </button>
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='confirmPassword'>Xác nhận mật khẩu</Label>
            <div className='relative'>
              <Lock className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
              <Input
                id='confirmPassword'
                type={showPassword ? 'text' : 'password'}
                placeholder='••••••••'
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className='pl-9'
                required
                disabled={isLoading}
                minLength={8}
              />
            </div>
          </div>

          <Button
            type='submit'
            className='bg-mainColor1-600 hover:bg-mainColor1-700 w-full'
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Đang đăng ký...
              </>
            ) : (
              'Đăng ký'
            )}
          </Button>
        </form>

        <div className='my-6'>
          <div className='relative'>
            <Separator />
            <span className='bg-card text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-xs'>
              Hoặc đăng ký với
            </span>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-4'>
          <Button
            variant='outline'
            type='button'
            onClick={() => handleOAuthSignUp('oauth_google')}
            disabled={isLoading}
          >
            <svg className='mr-2 h-4 w-4' viewBox='0 0 24 24'>
              <path
                fill='currentColor'
                d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
              />
              <path
                fill='currentColor'
                d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
              />
              <path
                fill='currentColor'
                d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
              />
              <path
                fill='currentColor'
                d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
              />
            </svg>
            Google
          </Button>
          <Button
            variant='outline'
            type='button'
            onClick={() => handleOAuthSignUp('oauth_github')}
            disabled={isLoading}
          >
            <svg
              className='mr-2 h-4 w-4'
              viewBox='0 0 24 24'
              fill='currentColor'
            >
              <path d='M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z' />
            </svg>
            GitHub
          </Button>
        </div>
      </CardContent>
      <CardFooter className='flex justify-center'>
        <p className='text-muted-foreground text-sm'>
          Đã có tài khoản?{' '}
          <Link
            href='/sign-in'
            className='text-mainColor1-600 hover:text-mainColor1-700 font-medium'
          >
            Đăng nhập
          </Link>
        </p>
      </CardFooter>
    </Card>
  )
}
