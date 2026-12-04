import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { PrismaService } from 'prisma/prisma.service'

import {
  appendLine,
  crawl,
  discover,
  Job,
  readLines,
  ShopVnbClient
} from './crawl'
import { applyImportBatch, assertReviewedSources, planImport } from './import'
import {
  buildReviewManifest,
  digest,
  manifestSchema,
  normalizeProduct,
  ProductOutcome
} from './normalize'

const sample = resolve(
  __dirname,
  '../../../../artifacts/shopvnb-sample/products.json'
)
const batchSize = 20

const reportToStdout = (value: unknown) =>
  process.stdout.write(JSON.stringify(value) + '\n')

function positiveInt(value: string | undefined) {
  if (value === undefined) return undefined
  if (
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) <= 0
  ) {
    throw new Error('Expected a positive integer')
  }
  return Number(value)
}

async function atomicWrite(path: string, content: string) {
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, content)
  await rename(temp, path)
}

function targetId(databaseUrl: string) {
  const url = new URL(databaseUrl)
  const schema = url.searchParams.get('schema') ?? 'public'
  return `${url.hostname}:${url.port || '5432'}${url.pathname}?schema=${schema}`
}

export async function main(argv = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      dir: { type: 'string' },
      pilot: { type: 'string' },
      limit: { type: 'string' },
      'max-urls': { type: 'string' },
      'refresh-badminton': { type: 'boolean' },
      manifest: { type: 'string' },
      sha256: { type: 'string' },
      target: { type: 'string' },
      apply: { type: 'boolean' },
      'dry-run': { type: 'boolean' }
    }
  })
  const [command] = positionals
  if (
    !values.dir ||
    positionals.length !== 1 ||
    !['discover', 'crawl', 'validate', 'import'].includes(command)
  ) {
    throw new Error(
      'Usage: shopvnb:catalog <discover|crawl|validate|import> --dir <run-directory>'
    )
  }
  const directory = resolve(values.dir)
  await mkdir(directory, { recursive: true })
  const file = (name: string) => resolve(directory, name)
  const urls = file('urls.jsonl')
  const outcomes = file('crawl.jsonl')
  const receipt = file('discovery.json')
  const maxUrls = positiveInt(values['max-urls'])
  if (
    values['refresh-badminton'] &&
    (command !== 'crawl' || !maxUrls || values.limit)
  ) {
    throw new Error(
      'Use --refresh-badminton with crawl --max-urls and omit --limit'
    )
  }

  if (command === 'discover') {
    const pilot = positiveInt(values.pilot)
    const mode = pilot ? `pilot:${pilot}` : 'full'
    const previous = await readFile(receipt, 'utf8').catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return null
        throw error
      }
    )
    if (previous && (JSON.parse(previous) as { mode: string }).mode !== mode)
      throw new Error('Use separate pilot and full run directories')
    if (!previous)
      await atomicWrite(receipt, JSON.stringify({ mode, complete: false }))
    const queued = await readLines<Job>(urls, true)
    const known = new Set(queued.map((row) => row.url))
    const jobKey = ({ url, categoryUrl }: Job) =>
      url + '|' + (categoryUrl ?? '')
    const evidence = new Set(queued.map(jobKey))
    const discovered = await discover(
      new ShopVnbClient(),
      async (job) => {
        const key = jobKey(job)
        if (evidence.has(key)) return
        await appendLine(urls, job)
        known.add(job.url)
        evidence.add(key)
      },
      pilot,
      (issue) => appendLine(file('discovery-errors.jsonl'), issue)
    )
    await atomicWrite(
      receipt,
      JSON.stringify({ mode, complete: true, discovered: known.size })
    )
    reportToStdout({ discovered, queued: known.size })
    return
  }

  const discoveredJobs = await readLines<Job>(urls)
  const byUrl = new Map<string, Job>()
  const categoryPaths = new Map<string, Set<string>>()
  for (const job of discoveredJobs) {
    const previous = byUrl.get(job.url)
    if (!previous || (!previous.categoryHint && job.categoryHint))
      byUrl.set(job.url, job)
    if (job.categoryUrl) {
      const paths = categoryPaths.get(job.url) ?? new Set<string>()
      paths.add(job.categoryUrl)
      categoryPaths.set(job.url, paths)
    }
  }
  const jobs = [...byUrl.values()].slice(0, maxUrls)
  const selected = new Set(jobs.map(({ url }) => url))
  if (!jobs.length) throw new Error('Run discovery first')
  const discovery = JSON.parse(await readFile(receipt, 'utf8')) as {
    mode: string
    complete: boolean
    discovered?: number
  }
  if (
    command !== 'validate' &&
    (!discovery.complete || discovery.discovered !== byUrl.size)
  ) {
    throw new Error('Finish sitemap discovery before proceeding')
  }
  const previous = (
    await readLines<ProductOutcome>(outcomes, command === 'crawl')
  ).filter(({ url }) => selected.has(url))
  const latest = new Map(previous.map((row) => [row.url, row]))
  if (command === 'crawl') {
    const done = new Set(
      [...latest.values()]
        .filter((row) => row.status !== 'retryable')
        .map((row) => row.url)
    )
    const client = new ShopVnbClient()
    const result = await crawl(
      client,
      jobs,
      done,
      normalizeProduct,
      (row) => appendLine(outcomes, row),
      positiveInt(values.limit)
    )
    reportToStdout(result)
    if (result.stopped) {
      process.exitCode = 2
      return
    }
    if (values['refresh-badminton']) {
      const candidates = jobs.filter(({ url }) => {
        const row = latest.get(url)?.product
        return (
          row?.scope === 'badminton' &&
          (!Object.hasOwn(row, 'sourceReviewCountEvidence') ||
            !Object.hasOwn(row, 'sourceSizes'))
        )
      })
      const refresh = await crawl(
        client,
        candidates,
        new Set(),
        normalizeProduct,
        (row) => {
          const refreshErrors = file('refresh-errors.jsonl')
          if (row.status !== 'ok') return appendLine(refreshErrors, row)
          if (
            row.product?.externalId !== latest.get(row.url)?.product?.externalId
          ) {
            return appendLine(refreshErrors, {
              url: row.url,
              status: 'blocked',
              fetchedAt: row.fetchedAt,
              reason: 'Source product ID changed during refresh'
            })
          }
          return appendLine(outcomes, row)
        }
      )
      reportToStdout({ refresh })
      if (refresh.stopped) process.exitCode = 2
    }
    return
  }

  if (command === 'validate') {
    const result = buildReviewManifest(
      previous,
      jobs.length,
      new Map(jobs.map(({ url, categoryHint }) => [url, categoryHint])),
      categoryPaths
    )
    await Promise.all([
      atomicWrite(
        file('products.jsonl'),
        result.rows.map((row) => JSON.stringify(row)).join('\n') +
          (result.rows.length ? '\n' : '')
      ),
      atomicWrite(file('review.csv'), '\ufeff' + result.csv),
      atomicWrite(
        file('draft.json'),
        JSON.stringify(result.draft, null, 2) + '\n'
      ),
      atomicWrite(
        file('report.json'),
        JSON.stringify(
          {
            ...result.report,
            discovered: byUrl.size,
            selected: jobs.length
          },
          null,
          2
        ) + '\n'
      )
    ])
    reportToStdout({
      ...result.report,
      discovered: byUrl.size,
      selected: jobs.length
    })
    await atomicWrite(
      file('pending.jsonl'),
      jobs
        .filter(
          ({ url }) =>
            !latest.has(url) || latest.get(url)?.status === 'retryable'
        )
        .map((row) => JSON.stringify(row))
        .join('\n')
    )
    return
  }

  if (
    !values.manifest ||
    !values.target ||
    Boolean(values.apply) === Boolean(values['dry-run'])
  ) {
    throw new Error(
      'Import requires --manifest, --target and exactly one of --dry-run/--apply'
    )
  }
  // Only import reads the backend database environment.
  const { config } = await import('dotenv')
  config({ quiet: true })
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl || values.target !== targetId(databaseUrl))
    throw new Error('DB target differs from --target')
  const manifest = await readFile(resolve(values.manifest), 'utf8')
  const hash = digest(manifest)
  if (values.apply && values.sha256 !== hash)
    throw new Error('Approved manifest SHA-256 does not match')
  const { products } = manifestSchema.parse(JSON.parse(manifest))
  const { rows } = buildReviewManifest(
    previous,
    jobs.length,
    new Map(jobs.map(({ url, categoryHint }) => [url, categoryHint])),
    categoryPaths
  )
  assertReviewedSources(products, rows)
  const seedRows = JSON.parse(await readFile(sample, 'utf8')) as {
    source_product_id: string
  }[]
  const protectedIds = new Set(seedRows.map((row) => row.source_product_id))
  if (protectedIds.size !== 12)
    throw new Error('Expected all twelve protected sample IDs')
  const prisma = new PrismaService()
  try {
    const batches = Array.from(
      { length: Math.ceil(products.length / batchSize) },
      (_unused, index) =>
        products.slice(index * batchSize, (index + 1) * batchSize)
    )
    const report = {
      wouldCreate: 0,
      matched: 0,
      protected: 0,
      conflicts: [] as { externalId: string; reason: string }[]
    }
    const brandNames = new Map<string, string>()
    const media = new Set<string>()
    for (const product of products) {
      const name = product.brand.toLowerCase()
      const existing = brandNames.get(product.brandSlug)
      if (existing && existing !== name) {
        throw new Error(`Inconsistent brand mapping for ${product.brandSlug}`)
      }
      brandNames.set(product.brandSlug, name)
    }
    for (const batch of batches) {
      const plan = await planImport(prisma, batch, protectedIds)
      for (const row of plan.accepted) {
        media.add(row.imageUrl)
        for (const variant of row.variants) media.add(variant.imageUrl)
      }
      report.wouldCreate += plan.accepted.length
      report.matched += plan.matched.length
      report.protected += plan.protectedIds.length
      report.conflicts.push(...plan.conflicts)
    }
    reportToStdout({
      sha256: hash,
      ...report,
      protectedSampleIds: [...protectedIds]
    })
    if (report.conflicts.length) {
      process.exitCode = 2
      return
    }
    if (!values.apply) return
    const mediaProgress = file('media-checks.jsonl')
    const checked = new Set(
      (await readLines<{ manifest: string; url: string }>(mediaProgress))
        .filter(({ manifest }) => manifest === hash)
        .map(({ url }) => url)
    )
    const client = new ShopVnbClient()
    for (const url of media) {
      if (checked.has(url)) continue
      await client.checkImage(url)
      await appendLine(mediaProgress, {
        manifest: hash,
        url,
        verifiedAt: new Date().toISOString()
      })
    }
    for (const [index, batch] of batches.entries()) {
      const result = await applyImportBatch(prisma, batch, protectedIds)
      await appendLine(file('import.jsonl'), {
        manifest: hash,
        target: values.target,
        batch: index + 1,
        ...result
      })
      reportToStdout({
        batch: index + 1,
        created: result.created.length,
        matched: result.matched.length,
        protected: result.protectedIds.length
      })
    }
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    process.stderr.write(
      (error instanceof Error
        ? error.message
        : 'Unexpected catalog CLI failure') + '\n'
    )
    process.exitCode = 1
  })
}
