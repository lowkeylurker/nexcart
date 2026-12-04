import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { main } from './cli'
import { readLines, ShopVnbClient } from './crawl'
import { normalizeProduct, ProductOutcome } from './normalize'

const fixture = (id: number) => `
  <ol itemtype="https://schema.org/BreadcrumbList">
    <li itemprop="item"><span itemprop="name">Vợt cầu lông</span></li>
  </ol>
  <section itemscope itemtype="https://schema.org/Product">
    <meta itemprop="productID" content="${id}">
    <h1>Vợt cầu lông ${id}</h1>
    <div itemprop="aggregateRating">
      <meta itemprop="ratingValue" content="5">
      <meta itemprop="reviewCount" content="1">
    </div>
  </section>
`

it('caps discovery on resume and refreshes only legacy badminton results within the cap', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shopvnb-cli-'))
  const jobs = [1, 2, 3].map((id) => ({
    url: `https://shopvnb.com/vot-${id}.html`
  }))
  const [, , outside] = jobs
  const out = join(dir, 'crawl.jsonl')
  const first = jobs[0]
  const legacy = normalizeProduct(fixture(1), first, '')
  Reflect.deleteProperty(legacy, 'sourceSizes')
  const fetchPage = jest.spyOn(ShopVnbClient.prototype, 'get')
  const stdout = jest.spyOn(process.stdout, 'write').mockReturnValue(true)
  try {
    await writeFile(
      join(dir, 'discovery.json'),
      JSON.stringify({ mode: 'full', complete: true, discovered: 3 })
    )
    await writeFile(
      join(dir, 'urls.jsonl'),
      jobs.map((job) => JSON.stringify(job)).join('\n') + '\n'
    )
    await writeFile(
      out,
      JSON.stringify({
        url: first.url,
        status: 'ok',
        fetchedAt: '',
        product: legacy
      }) + '\n'
    )
    fetchPage.mockResolvedValueOnce({ url: jobs[1].url, html: fixture(2) })
    fetchPage.mockResolvedValueOnce({ url: outside.url, html: fixture(3) })
    fetchPage.mockResolvedValueOnce({ url: first.url, html: fixture(1) })
    const scope = ['--dir', dir, '--max-urls', '2']
    const crawl = ['crawl', ...scope, '--refresh-badminton']
    await main(crawl)
    await main(crawl)
    await main(['validate', ...scope])

    expect(fetchPage.mock.calls).toEqual([
      [jobs[1].url],
      [first.url],
      [first.url]
    ])
    const history = await readLines<ProductOutcome>(out)
    expect(history).toHaveLength(3)
    expect(history.some(({ url }) => url === outside.url)).toBe(false)
    expect(history.at(-1)?.product?.sourceRating).toBe(5)
    expect(history.at(-1)?.product?.sourceSizes).toEqual([])
    expect(await readLines(join(dir, 'refresh-errors.jsonl'))).toMatchObject([
      { url: first.url, reason: 'Source product ID changed during refresh' }
    ])
    expect(
      JSON.parse(await readFile(join(dir, 'report.json'), 'utf8'))
    ).toMatchObject({
      discovered: 3,
      selected: 2,
      processed: 2,
      pending: 0,
      badminton: 2
    })
  } finally {
    fetchPage.mockRestore()
    stdout.mockRestore()
    await rm(dir, { recursive: true, force: true })
  }
})
