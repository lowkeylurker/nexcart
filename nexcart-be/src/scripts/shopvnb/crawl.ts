import { load } from 'cheerio'
import { appendFile, readFile, truncate } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'
import robotsParser from 'robots-parser'

const origin = 'https://shopvnb.com'
const robotsUrl = origin + '/robots.txt'
const userAgent = 'NexCartCatalog/1.0'
const productSitemap = /^\/sitemap\/san-pham\/page-\d+\.xml$/
const categoryPaths = new Map([
  ['vot-cau-long', 'Vợt cầu lông'],
  ['giay-cau-long', 'Giày cầu lông'],
  ['ao-cau-long', 'Áo cầu lông'],
  ['quan-cau-long', 'Quần cầu lông'],
  ['qua-cau-long', 'Quả cầu lông'],
  ['cuoc-dan-vot-cau-long', 'Cước đan vợt cầu lông'],
  ['tui-vot-cau-long', 'Túi vợt cầu lông'],
  ['balo-cau-long', 'Balo cầu lông'],
  ['phu-kien-cau-long', 'Phụ kiện cầu lông'],
  ['may-dan-va-tham-cau-long', 'Máy đan và thảm cầu lông']
])
const blockedPath =
  /^\/(?:ajax|quanlyshop|admin|banhang|qlns|dang-nhap|dang-ky)(?:\/|$)/i
const maxBody = 4 * 1024 * 1024

export interface Job {
  url: string
  categoryHint?: string
  categoryUrl?: string
}

export interface Outcome {
  url: string
  status: 'ok' | 'missing' | 'blocked' | 'retryable'
  fetchedAt: string
  reason?: string
}

export class FetchFailure extends Error {
  constructor(
    readonly status: Outcome['status'],
    message: string,
    readonly stop = false
  ) {
    super(message)
  }
}

export function sourceUrl(input: string, from = origin): URL {
  const url = new URL(input, from)
  if (
    url.origin !== origin ||
    url.username ||
    url.password ||
    blockedPath.test(decodeURIComponent(url.pathname))
  ) {
    throw new FetchFailure('blocked', 'URL outside public crawl scope')
  }
  url.hash = ''
  return url
}

export function canonicalProductUrl(input: string, from = origin) {
  const url = sourceUrl(input, from)
  url.search = ''
  if (!/^\/[a-z\d][a-z\d-]*\.html$/.test(url.pathname)) {
    throw new FetchFailure('blocked', 'Not a canonical product path')
  }
  return url.href
}

async function bodyText(response: Response) {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      total += value.length
      if (total > maxBody)
        throw new FetchFailure('retryable', 'Oversized response')
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function retryDelay(response: Response | undefined, attempt: number) {
  const retryAfter = response?.headers.get('retry-after')?.trim()
  if (!retryAfter) return 1500 * 2 ** attempt
  const delay = /^\d+$/.test(retryAfter)
    ? Number(retryAfter) * 1000
    : Date.parse(retryAfter) - Date.now()
  return Number.isFinite(delay) ? Math.max(1500, delay) : 1500 * 2 ** attempt
}

export class ShopVnbClient {
  private rules?: ReturnType<typeof robotsParser>
  private imageRules?: ReturnType<typeof robotsParser>
  private nextRequestAt = 0

  constructor(
    private readonly fetcher = fetch,
    private readonly wait = (ms: number) => setTimeout(ms)
  ) {}

  private async request(url: URL): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      await this.wait(Math.max(0, this.nextRequestAt - Date.now()))
      this.nextRequestAt = Date.now() + 1500
      let response: Response | undefined
      try {
        response = await this.fetcher(url, {
          headers: { 'User-Agent': userAgent },
          redirect: 'manual',
          signal: AbortSignal.timeout(20000)
        })
      } catch {
        if (attempt === 3)
          throw new FetchFailure('retryable', 'Network retry limit')
      }

      if (response) {
        const code = response.status
        if (response.ok || [301, 302, 303, 307, 308].includes(code))
          return response
        const delay = retryDelay(response, attempt)
        await response.body?.cancel().catch(() => undefined)
        if (code === 403) throw new FetchFailure('blocked', 'HTTP 403', true)
        if (code === 404 || code === 410)
          throw new FetchFailure('missing', `HTTP ${code}`)
        if (code === 429 && (attempt === 3 || delay > 120000)) {
          throw new FetchFailure(
            'retryable',
            'HTTP 429; resume after Retry-After',
            true
          )
        }
        if (code === 429 || code >= 500) {
          if (attempt === 3)
            throw new FetchFailure('retryable', `HTTP ${code}; retry limit`)
          await this.wait(delay)
          continue
        }
        throw new FetchFailure('blocked', `HTTP ${code}`, code === 401)
      }
      await this.wait(retryDelay(undefined, attempt))
    }
  }

  async get(input: string) {
    if (!this.rules) {
      const response = await this.request(new URL(robotsUrl))
      if (!response.ok)
        throw new FetchFailure('blocked', 'Cannot read robots.txt', true)
      this.rules = robotsParser(robotsUrl, await bodyText(response))
    }
    let url = sourceUrl(input)
    for (let redirect = 0; redirect <= 4; redirect++) {
      if (this.rules.isAllowed(url.href, userAgent) !== true) {
        throw new FetchFailure('blocked', 'Disallowed by robots.txt')
      }
      let response = await this.request(url)
      for (let attempt = 0; response.ok; attempt++) {
        try {
          return { url: url.href, html: await bodyText(response) }
        } catch (error) {
          if (error instanceof FetchFailure) throw error
          if (attempt === 3)
            throw new FetchFailure('retryable', 'Response body retry limit')
          await this.wait(retryDelay(undefined, attempt))
          response = await this.request(url)
        }
      }
      const location = response.headers.get('location')
      await response.body?.cancel().catch(() => undefined)
      if (!location) break
      url = sourceUrl(location, url.href)
    }
    throw new FetchFailure('blocked', 'Invalid or excessive redirect')
  }

  async checkImage(input: string) {
    const url = new URL(input)
    if (
      url.origin !== 'https://cdn.shopvnb.com' ||
      url.username ||
      url.password ||
      url.search ||
      !/^\/uploads\/(gallery|san_pham)\//.test(url.pathname)
    ) {
      throw new FetchFailure('blocked', 'Image outside ShopVNB CDN scope')
    }
    if (!this.imageRules) {
      const rulesUrl = new URL('/robots.txt', url)
      let rules = ''
      try {
        const response = await this.request(rulesUrl)
        if (!response.ok)
          throw new FetchFailure('blocked', 'Cannot read CDN robots.txt', true)
        rules = await bodyText(response)
      } catch (error) {
        if (!(error instanceof FetchFailure && error.status === 'missing'))
          throw error
      }
      this.imageRules = robotsParser(rulesUrl.href, rules)
    }
    if (this.imageRules.isAllowed(url.href, userAgent) !== true) {
      throw new FetchFailure('blocked', 'Image disallowed by CDN robots.txt')
    }
    const response = await this.request(url)
    const type = response.headers.get('content-type')?.split(';')[0].trim()
    await response.body?.cancel().catch(() => undefined)
    if (
      !response.ok ||
      !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(
        type ?? ''
      )
    ) {
      throw new FetchFailure(
        'blocked',
        'Expected a public image at ' + url.href
      )
    }
  }
}

export function sitemapLocations(xml: string) {
  const $ = load(xml, { xmlMode: true })
  if (!$('sitemapindex, urlset').length) throw new Error('Invalid sitemap XML')
  return $('sitemap > loc, url > loc')
    .map((_i, el) => $(el).text().trim())
    .get()
}

function categoryLinks(html: string, page: URL) {
  const $ = load(html)
  const products = new Set<string>()
  const pages = new Set<string>()
  $('a[href]').each((_index, el) => {
    const href = $(el).attr('href')
    if (!href) return
    try {
      const url = sourceUrl(href, page.href)
      if (
        url.pathname.replace(/\.html$/, '') ===
        page.pathname.replace(/\.html$/, '')
      ) {
        const number = url.searchParams.get('page')
        if (number && /^\d+$/.test(number) && Number(number) > 1) {
          url.search = new URLSearchParams({ page: number }).toString()
          pages.add(url.href)
        }
        return
      }
      const card = $(el).closest(
        '.product-info, .product-box, .item_product_main'
      )
      if (card.length) {
        products.add(canonicalProductUrl(url.href))
      }
    } catch (error) {
      if (
        !(
          error instanceof FetchFailure ||
          error instanceof URIError ||
          error instanceof TypeError
        )
      )
        throw error
    }
  })
  return { products, pages }
}

export async function discover(
  client: ShopVnbClient,
  emit: (job: Job) => Promise<void>,
  pilot?: number,
  reject: (row: { url: string; reason: string }) => Promise<void> = () =>
    Promise.resolve()
) {
  const seen = new Set<string>()
  const evidence = new Set<string>()
  const queue = async (job: Job) => {
    const key = job.url + '|' + (job.categoryUrl ?? '')
    if (evidence.has(key) || (!job.categoryUrl && seen.has(job.url))) return
    seen.add(job.url)
    evidence.add(key)
    await emit(job)
  }
  const index = sitemapLocations(
    (await client.get(origin + '/sitemaps.xml')).html
  )
  const publicLocations = async (locations: string[]) => {
    const publicUrls: string[] = []
    for (const raw of locations) {
      try {
        publicUrls.push(sourceUrl(raw).href)
      } catch {
        await reject({ url: raw, reason: 'URL outside public crawl scope' })
      }
    }
    return publicUrls
  }
  const categories = await publicLocations(
    sitemapLocations((await client.get(origin + '/sitemap/danh-muc.xml')).html)
  )
  const roots = [...categoryPaths].flatMap(([slug, categoryHint]) => {
    const url = categories.find(
      (candidate) =>
        new URL(candidate).pathname.replace(/\.html$/, '') === `/${slug}`
    )
    return url ? [{ url, categoryHint }] : []
  })
  if (!roots.length) throw new Error('No public badminton categories found')
  if (pilot) {
    const groups: Job[][] = []
    for (const root of roots) {
      const page = await client.get(root.url)
      groups.push(
        [...categoryLinks(page.html, new URL(page.url)).products].map(
          (url) => ({
            url,
            categoryHint: root.categoryHint,
            categoryUrl: root.url
          })
        )
      )
    }
    for (
      let i = 0;
      seen.size < pilot && groups.some((group) => i < group.length);
      i++
    ) {
      for (const group of groups) {
        if (group[i] && seen.size < pilot) await queue(group[i])
      }
    }
    return seen.size
  }
  for (const root of roots) {
    const pages = new Set([root.url])
    for (const url of pages) {
      const page = await client.get(url)
      const links = categoryLinks(page.html, new URL(page.url))
      for (const product of links.products)
        await queue({
          url: product,
          categoryHint: root.categoryHint,
          categoryUrl: root.url
        })
      for (const link of links.pages) pages.add(link)
    }
  }
  const shards = (
    await publicLocations(
      index.filter((url) => url.includes('/sitemap/san-pham/'))
    )
  ).filter((url) => productSitemap.test(new URL(url).pathname))
  if (!shards.length) throw new Error('No public product sitemap shards found')
  for (const shard of new Set(shards)) {
    for (const url of await publicLocations(
      sitemapLocations((await client.get(shard)).html)
    )) {
      try {
        await queue({ url: canonicalProductUrl(url) })
      } catch (error) {
        if (!(error instanceof FetchFailure)) throw error
        await reject({ url, reason: error.message })
      }
    }
  }
  return seen.size
}

export async function readLines<T>(
  path: string,
  repairTail = false
): Promise<T[]> {
  try {
    const input = await readFile(path)
    const end = input.lastIndexOf(10) + 1
    const complete = input.subarray(0, end).toString('utf8')
    const tail = input.subarray(end).toString('utf8')
    const rows = complete
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as T)
    if (tail) {
      try {
        rows.push(JSON.parse(tail) as T)
        if (repairTail) await appendFile(path, '\n')
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        if (repairTail) await truncate(path, end)
      }
    }
    return rows
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

export function appendLine(path: string, row: unknown) {
  return appendFile(path, JSON.stringify(row) + '\n')
}

export async function crawl<T>(
  client: ShopVnbClient,
  jobs: Job[],
  completed: Set<string>,
  parse: (html: string, job: Job, fetchedAt: string) => T,
  write: (outcome: Outcome & { product?: T }) => Promise<void>,
  limit = Number.POSITIVE_INFINITY
) {
  let processed = 0
  for (const job of jobs) {
    if (completed.has(job.url)) continue
    if (processed >= limit) return { processed, stopped: false }
    const fetchedAt = new Date().toISOString()
    try {
      const response = await client.get(job.url)
      await write({
        url: job.url,
        status: 'ok',
        fetchedAt,
        product: parse(response.html, { ...job, url: response.url }, fetchedAt)
      })
    } catch (error) {
      if (!(error instanceof FetchFailure)) throw error
      await write({
        url: job.url,
        status: error.status,
        fetchedAt,
        reason: error.message
      })
      if (error.stop) return { processed: processed + 1, stopped: true }
    }
    processed++
  }
  return { processed, stopped: false }
}
