import type { Metadata } from 'next'
import { forbidden } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Không có quyền truy cập'
}

export default function ForbiddenPage() {
  forbidden()
}
