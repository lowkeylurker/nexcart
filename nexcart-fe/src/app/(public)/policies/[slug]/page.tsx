import { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Card, CardContent } from '@/components/ui/card'
import { POLICIES, POLICY_SLUGS } from '@/lib/constants/policies'

interface PolicyPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params
}: PolicyPageProps): Promise<Metadata> {
  const { slug } = await params
  const policy = POLICIES[slug]

  if (!policy) {
    return { title: 'Không tìm thấy' }
  }

  return {
    title: `${policy.title} | NexCart`,
    description: `${policy.title} - Quy định và chính sách của NexCart`
  }
}

export default async function PolicyPage({ params }: PolicyPageProps) {
  const { slug } = await params
  const policy = POLICIES[slug]

  if (!policy) {
    notFound()
  }

  return (
    <Card className='border-0 shadow-sm'>
      <CardContent className='p-8'>
        <div className='mb-6'>
          <h1 className='mb-2 text-3xl font-bold text-gray-900 dark:text-white'>
            {policy.title}
          </h1>
          <p className='text-sm text-gray-500'>
            Cập nhật lần cuối: {policy.lastUpdated}
          </p>
        </div>

        <div
          className='prose prose-gray dark:prose-invert prose-headings:font-semibold prose-h2:text-xl prose-h3:text-lg prose-p:text-gray-600 dark:prose-p:text-gray-300 prose-a:text-primary prose-table:text-sm max-w-none'
          dangerouslySetInnerHTML={{ __html: formatMarkdown(policy.content) }}
        />
      </CardContent>
    </Card>
  )
}

// Simple markdown to HTML converter
function formatMarkdown(content: string): string {
  return (
    content
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // Bold
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      // Lists
      .replace(/^- (.*$)/gim, '<li>$1</li>')
      // Tables
      .replace(/\|(.+)\|/g, (match, content) => {
        const cells = content.split('|').map((cell: string) => cell.trim())
        if (cells.every((cell: string) => cell.match(/^-+$/))) {
          return '' // Skip separator row
        }
        const cellType = match.includes('---') ? 'th' : 'td'
        return `<tr>${cells.map((cell: string) => `<${cellType}>${cell}</${cellType}>`).join('')}</tr>`
      })
      // Paragraphs
      .replace(/\n\n/g, '</p><p>')
      // Line breaks
      .replace(/\n/g, '<br/>')
      // Wrap in paragraph
      .replace(/^(.*)$/gm, (match) => {
        if (
          match.startsWith('<h') ||
          match.startsWith('<li') ||
          match.startsWith('<tr') ||
          match.startsWith('</') ||
          match.trim() === ''
        ) {
          return match
        }
        return `<p>${match}</p>`
      })
      // Wrap lists
      .replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>')
      // Clean up empty tags
      .replace(/<p><\/p>/g, '')
      .replace(/<p><br\/><\/p>/g, '')
  )
}
