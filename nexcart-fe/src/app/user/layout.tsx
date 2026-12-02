import { SidebarProvider, SidebarTrigger } from '@/components/ui/Sidebar'

import UserSidebar from './_components/UserSidebar'
import ClientUserLayout from './ClientUserLayout'

export default function UserLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider
      style={
        {
          '--sidebar-width': '14rem'
        } as React.CSSProperties
      }
    >
      <UserSidebar />
      <main className='min-w-0 flex-1'>
        <div className='border-rule bg-paper border-b px-4 py-2 md:hidden'>
          <SidebarTrigger aria-label='Mở menu tài khoản' />
        </div>
        <ClientUserLayout>{children}</ClientUserLayout>
      </main>
    </SidebarProvider>
  )
}
