import { crawl, FetchFailure, ShopVnbClient, sitemapLocations } from './crawl'

const origin = 'https://shopvnb.com'
const page = origin + '/vot-a.html'
const robots = 'User-agent: *\nDisallow: /ajax/'
const rules = () => new Response(robots)

describe('ShopVNB crawler', () => {
  it('checks robots again before a redirect and never requests the target', async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce(rules())
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: '/ajax/catalog' }
        })
      )
    const client = new ShopVnbClient(fetcher, () => Promise.resolve())
    await expect(client.get(page)).rejects.toMatchObject({ status: 'blocked' })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('backs off on 429 and stops on HTTP 403', async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce(rules())
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { 'retry-after': '8' } })
      )
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
    const wait = jest.fn().mockResolvedValue(undefined)
    const client = new ShopVnbClient(fetcher, wait)
    await expect(client.get(page)).rejects.toMatchObject({
      status: 'blocked',
      stop: true
    })
    expect(wait).toHaveBeenCalledWith(8000)
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it.each([404, 410])('classifies HTTP %s as missing', async (status) => {
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce(rules())
      .mockResolvedValueOnce(new Response(null, { status }))
    await expect(
      new ShopVnbClient(fetcher, () => Promise.resolve()).get(page)
    ).rejects.toMatchObject({ status: 'missing' })
  })

  it('limits retries for 5xx', async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce(rules())
      .mockImplementation(() =>
        Promise.resolve(new Response(null, { status: 503 }))
      )
    await expect(
      new ShopVnbClient(fetcher, () => Promise.resolve()).get(page)
    ).rejects.toMatchObject({ status: 'retryable' })
    expect(fetcher).toHaveBeenCalledTimes(5)
  })

  it('skips a checkpointed URL and writes the new response once', async () => {
    const client = new ShopVnbClient()
    const get = jest
      .spyOn(client, 'get')
      .mockResolvedValue({ url: page, html: 'fixture' })
    const save = jest.fn().mockResolvedValue(undefined)
    const result = await crawl(
      client,
      [{ url: origin + '/old.html' }, { url: page }],
      new Set([origin + '/old.html']),
      (html) => html,
      save
    )
    expect(result.processed).toBe(1)
    expect(get).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ url: page, status: 'ok', product: 'fixture' })
    )
  })

  it('does not advance beyond a blocked response requiring a stop', async () => {
    const client = new ShopVnbClient()
    const get = jest
      .spyOn(client, 'get')
      .mockRejectedValue(new FetchFailure('blocked', 'HTTP 403', true))
    await expect(
      crawl(
        client,
        [{ url: page }, { url: origin + '/other.html' }],
        new Set(),
        () => null,
        () => Promise.resolve()
      )
    ).resolves.toEqual({ processed: 1, stopped: true })
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('reads XML locations from the supplied sitemap', () => {
    expect(
      sitemapLocations(`<urlset><url><loc>${page}</loc></url></urlset>`)
    ).toEqual([page])
  })
})
