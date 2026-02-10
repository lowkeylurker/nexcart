'use client'

import { OTPInput } from 'input-otp'
import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState
} from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/**
 * OTP verification component.
 * Note: With Clerk integration, OTP verification for authentication is handled by Clerk.
 * This component is kept for backwards compatibility but may need to be updated
 * to use Clerk's verification methods.
 */
export default function OtpFillIn({
  open,
  setOpen,
  email,
  trigger
}: {
  open?: boolean
  setOpen?: Dispatch<SetStateAction<boolean>>
  email?: string
  trigger?: React.ReactNode
}) {
  const [value, setValue] = useState<string>('')
  const [hasGuessed, setHasGuessed] = useState<boolean | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (hasGuessed) {
      closeButtonRef.current?.focus()
    }
  }, [hasGuessed])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault?.()

    inputRef.current?.select()
    await new Promise((r) => setTimeout(r, 100))

    // OTP verification is now handled by Clerk
    // This is a placeholder - implement with Clerk's verification if needed
    toast.info(
      'OTP verification is now handled by Clerk. Please use Clerk authentication flow.'
    )
    console.log('OTP submitted:', value, 'for email:', email)
    setValue('')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <div className='flex flex-col items-center gap-2'>
          <div
            className='flex size-11 shrink-0 items-center justify-center rounded-full border'
            aria-hidden='true'
          >
            <svg
              className='stroke-zinc-800 dark:stroke-zinc-100'
              xmlns='http://www.w3.org/2000/svg'
              width='20'
              height='20'
              viewBox='0 0 32 32'
              aria-hidden='true'
            >
              <circle cx='16' cy='16' r='12' fill='none' strokeWidth='8' />
            </svg>
          </div>
          <DialogHeader>
            <DialogTitle className='sm:text-center'>
              {hasGuessed ? 'Xác thực thành công!' : 'Nhập mã xác nhận'}
            </DialogTitle>
            <DialogDescription className='sm:text-center'>
              {hasGuessed
                ? 'Mã OTP của bạn đã được xác thực!'
                : 'Kiểm tra email của bạn và nhập mã OTP'}
            </DialogDescription>
          </DialogHeader>
        </div>

        {hasGuessed ? (
          <div className='text-center'>
            <DialogClose asChild>
              <Button type='button' ref={closeButtonRef}>
                Đóng
              </Button>
            </DialogClose>
          </div>
        ) : (
          <div className='space-y-4'>
            <div className='flex justify-center'>
              <OTPInput
                id='cofirmation-code'
                ref={inputRef}
                value={value}
                onChange={setValue}
                containerClassName='flex items-center gap-3 has-disabled:opacity-50'
                maxLength={6}
                onFocus={() => setHasGuessed(undefined)}
                render={({ slots }) => (
                  <div className='flex gap-2'>
                    {slots.map((slot, idx) => (
                      <Slot key={idx} {...slot} />
                    ))}
                  </div>
                )}
                onComplete={onSubmit}
              />
            </div>
            {hasGuessed === false && (
              <p
                className='text-muted-foreground text-center text-xs'
                role='alert'
                aria-live='polite'
              >
                Mã không hợp lệ. Hãy thử lại.
              </p>
            )}
            <p className='text-center text-sm'>
              <a className='underline hover:no-underline' href='#'>
                Gửi lại mã
              </a>
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Slot(props: { isActive: boolean; char: string | null; key: number }) {
  return (
    <div
      className={cn(
        'border-input bg-background text-foreground flex size-9 items-center justify-center rounded-md border font-medium shadow-xs transition-[color,box-shadow]',
        { 'border-ring ring-ring/50 z-10 ring-[3px]': props.isActive }
      )}
    >
      {props.char !== null && <div>{props.char}</div>}
    </div>
  )
}
