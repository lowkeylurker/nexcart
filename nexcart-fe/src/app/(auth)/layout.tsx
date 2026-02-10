import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export default async function AuthLayout({
  children
}: {
  children: React.ReactNode
}) {
  const { userId } = await auth()

  // If user is already authenticated, redirect to home
  if (userId) {
    redirect('/')
  }

  return (
    <div className='flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900'>
      {children}
    </div>
  )
}
