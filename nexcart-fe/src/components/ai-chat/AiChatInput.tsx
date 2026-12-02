'use client'

import { Loader2, Send } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface AiChatInputProps {
  onSend: (message: string) => void
  isLoading: boolean
  placeholder?: string
}

export function AiChatInput({
  onSend,
  isLoading,
  placeholder = 'Nhập câu hỏi của bạn...'
}: AiChatInputProps) {
  const [value, setValue] = useState('')

  const handleSend = () => {
    if (!value.trim() || isLoading) return
    onSend(value.trim())
    setValue('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className='bg-background flex items-center gap-2 border-t p-3'>
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={isLoading}
        className='flex-1'
      />
      <Button
        size='icon'
        onClick={handleSend}
        disabled={!value.trim() || isLoading}
        className='h-9 w-9'
      >
        {isLoading ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : (
          <Send className='h-4 w-4' />
        )}
      </Button>
    </div>
  )
}
