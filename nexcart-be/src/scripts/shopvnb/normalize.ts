import { load } from 'cheerio'
import { createHash } from 'node:crypto'
import { z } from 'zod'

import {
  canonicalProductUrl,
  FetchFailure,
  Job,
  Outcome,
  sourceUrl
} from './crawl'

const clean = (value: string) => value.replace(/\s+/g, ' ').trim()
const fold = (value: string) =>
  clean(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
const slugify = (value: string) =>
  fold(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const otherSport = /pickle\s*ball|tennis|running|chay bo|bong ro|bong da/
const categories = [
  [/\b(tui|bao|balo|ba lo|may dan|tham)\b/, 'tui-phu-kien'],
  [/\b(cuoc|quan can|day dan)\b/, 'cuoc-quan-can'],
  [/\bvot cau long\b/, 'vot-cau-long'],
  [/\bgiay cau long\b/, 'giay-cau-long'],
  [/\b(ao|quan|vay|quan ao|trang phuc) cau long\b/, 'quan-ao-cau-long'],
  [/\b(qua cau|ong cau)\b/, 'qua-cau-long'],
  [/\bphu kien\b/, 'tui-phu-kien']
] as const

export function classifyCategory(breadcrumbs: string[], hint?: string) {
  const context = fold(breadcrumbs.join(' '))
  const categoryContext = fold([...breadcrumbs, hint ?? ''].join(' '))
  const positive = /cau long|badminton/.test(categoryContext)
  const negative = otherSport.test(context)
  if (negative && !positive)
    return { scope: 'excluded', categorySlug: null } as const
  if (!positive || negative)
    return { scope: 'review', categorySlug: null } as const
  const categorySlug = [...breadcrumbs]
    .reverse()
    .concat(hint ?? '')
    .map(
      (crumb) => categories.find(([pattern]) => pattern.test(fold(crumb)))?.[1]
    )
    .find(Boolean)
  return {
    scope: 'badminton',
    categorySlug: categorySlug ?? null
  } as const
}

export function approvedImage(input: string, page: string) {
  try {
    const url = new URL(input.trim(), page)
    if (
      url.protocol === 'https:' &&
      ['shopvnb.com', 'cdn.shopvnb.com'].includes(url.host) &&
      !url.username &&
      !url.password &&
      !url.search &&
      /^\/uploads\/(gallery|san_pham)\/[a-z\d_.%/-]+\.(?:webp|png|jpe?g|avif)$/i.test(
        url.pathname.replace(/^\/+/, '/')
      )
    ) {
      url.hostname = 'cdn.shopvnb.com'
      url.pathname = url.pathname.replace(/^\/+/, '/')
      url.hash = ''
      return url.href
    }
  } catch {
    return null
  }
  return null
}

const positiveMoney = z.number().int().positive().max(2147483647)
const sourceId = z.string().regex(/^\d{1,20}$/)
const sourcePage = z
  .string()
  .url()
  .refine((url) => {
    try {
      return canonicalProductUrl(url) === url
    } catch {
      return false
    }
  })
const cdnImage = z
  .string()
  .url()
  .refine((url) => approvedImage(url, 'https://shopvnb.com') === url)
const validSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const badmintonSlugs = new Set<string>(categories.map(([, slug]) => slug))
const text = z.string().trim().min(1)
const optionalMoney = (input: string) => {
  const value = /^\d+$/.test(input) ? Number(input) : null
  return positiveMoney.safeParse(value).success ? value : null
}
const safeText = (input: string) => !/[<>]/.test(input)
const markedVnd = (input: string) => {
  const amount = clean(input).match(
    /^(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:₫|đ|VND)$/i
  )?.[1]
  return optionalMoney(amount?.replace(/\./g, '') ?? '')
}
const markedVndRange = (input: string) => {
  const range = clean(input).match(/^(.+?)\s*[-–—]\s*(.+?(₫|đ|VND))$/i)
  if (!range) return null
  const [, lower, upper, currency] = range
  const min = markedVnd(lower) ?? markedVnd(lower + currency)
  const max = markedVnd(upper)
  return min != null && max != null && min <= max ? { min, max } : null
}
const nonnegativeInteger = (input: string) => {
  const value = Number(input)
  return /^\d+$/.test(input) && Number.isSafeInteger(value) ? value : null
}
const technicalLabel =
  /^(?:trong luong|chat lieu|mau sac|kich thuoc|chieu dai|xuat xu|thuong hieu|do cung|diem can bang|suc cang|chu vi can|vat lieu|khung vot|than vot|de giay|mat de|cong nghe)\b/
const availabilityByLabel = new Map([
  ['con hang', 'InStock'],
  ['het hang', 'OutOfStock'],
  ['tam het hang', 'OutOfStock']
])

export function normalizeProduct(html: string, job: Job, fetchedAt: string) {
  const $ = load(html)
  const product = $('[itemscope][itemtype$="/Product"]').first()
  if (!product.length)
    throw new FetchFailure('blocked', 'Missing public product markup')
  const prop = (selector: string, root = product) => {
    const element = root.find(selector).first()
    return clean(
      element.attr('content') ||
        element.attr('href') ||
        element.attr('src') ||
        element.text()
    )
  }
  const canonical = $('link[rel="canonical"]').first().attr('href') || job.url
  const url = canonicalProductUrl(canonical, job.url)
  const externalId = prop('[itemprop="productID"]')
  const name =
    clean(product.find('h1').first().text()) || prop('[itemprop="name"]')
  if (!sourceId.safeParse(externalId).success || !name) {
    throw new FetchFailure(
      'blocked',
      'Missing stable source product ID or name'
    )
  }

  const breadcrumbs = $(
    '[itemtype$="/BreadcrumbList"] [itemprop="item"] [itemprop="name"]'
  )
    .map((_i, el) => clean($(el).text()))
    .get()
    .filter(Boolean)
  const classification = classifyCategory(breadcrumbs, job.categoryHint)
  const breadcrumbUrls = $(
    '[itemtype$="/BreadcrumbList"] [itemprop="item"][href]'
  )
    .map((_i, element) => {
      const href = $(element).attr('href')
      if (!href) return null
      try {
        const breadcrumb = sourceUrl(href, url)
        return breadcrumb.pathname === '/' || breadcrumb.href === url
          ? null
          : breadcrumb.href
      } catch {
        return null
      }
    })
    .get()
  const offer = product.find('[itemprop="offers"]').first()
  const offerPrice =
    offer.children('[itemprop="price"]').first().attr('content') || ''
  const comparePrice =
    offer
      .find('[itemtype$="/PriceSpecification"] [itemprop="price"]')
      .first()
      .attr('content') || ''
  const sku = prop('[itemprop="sku"]') || null
  const brand = prop('[itemprop="brand"] [itemprop="name"]') || null
  const gallery = new Set<string>()
  for (const value of [
    prop('[itemprop="image"]'),
    $('meta[property="og:image"]').attr('content') || ''
  ]) {
    if (!value) continue
    const image = approvedImage(value, url)
    if (image) gallery.add(image)
  }
  product
    .find(
      '.swiper-slide img, .product-images img, .product-image img, #gallery img'
    )
    .each((_i, el) => {
      for (const attribute of ['data-image', 'data-src', 'src']) {
        const value = $(el).attr(attribute)
        const image = value && approvedImage(value, url)
        if (image) gallery.add(image)
      }
    })
  const description = product.find('[data-field="bai_viet"]').first()
  const descriptionText = description.clone()
  descriptionText.find('script, style, iframe').remove()
  descriptionText.find('br').replaceWith(' ')
  descriptionText.find('p, li, h2, h3, h4, td, th, div').append(' ')
  const sourceDescription =
    clean(descriptionText.text()) || prop('[itemprop="description"]') || null
  const specs = new Map<string, { field: string; content: string }>()
  const addSpec = (label: string, content: string, structured: boolean) => {
    const field = clean(label).replace(/^[\s–-]+|[\s:]+$/g, '')
    const key = fold(field)
    if (
      field &&
      content &&
      !specs.has(key) &&
      (structured || (field.length <= 65 && technicalLabel.test(key)))
    ) {
      specs.set(key, { field, content })
    }
  }
  product
    .find('#tab_thong_so tr, [data-field="bai_viet"] tr')
    .each((_i, el) => {
      const cells = $(el).children('td,th')
      if (cells.length !== 2 || cells.filter('td').length === 0) return
      addSpec(
        cells.eq(0).text(),
        clean(cells.eq(1).text()),
        $(el).closest('#tab_thong_so').length > 0
      )
    })
  description.find('p, li').each((_i, el) => {
    const pair = clean($(el).text()).match(/^([^:]{1,65}):\s*(.{1,200})$/)
    if (pair) addSpec(pair[1], pair[2], false)
  })
  const variantHints = product
    .find('.reprelst .item, [data-variant-id][data-sku]')
    .map((_i, el) => {
      const node = $(el)
      const label = clean(
        node.find('.rname').first().text() || node.attr('data-name') || ''
      )
      if (!label) return null
      const externalId = node.attr('data-variant-id') || null
      const sku = node.attr('data-sku') || null
      const option = node
        .attr('onclick')
        ?.match(
          /^\s*(?:return\s+)?ChonPhienBan_2\(['"]([a-z0-9_]+)['"]\s*,\s*['"](\d+)['"]\)\s*;?\s*$/i
        )
      const priceText = node.find('.price').first().text()
      const image = node.find('img').first()
      const imageUrl =
        [node.attr('data-image'), image.attr('data-src'), image.attr('src')]
          .map((value) => (value ? approvedImage(value, url) : null))
          .find(Boolean) ?? null
      return {
        label,
        externalId,
        sku,
        price: optionalMoney(node.attr('data-price') || ''),
        optionGroup: option?.[1] ?? null,
        optionId: option?.[2] ?? null,
        displayedPrice: markedVnd(priceText),
        displayedPriceRange: markedVndRange(priceText),
        imageUrl
      }
    })
    .get()
  const sizeHeading = product
    .find('label, legend, span, strong, p, div')
    .filter((_i, el) =>
      /^(?:chon\s+)?\[?(?:size|kich thuoc)\]?\s*:?$/.test(fold($(el).text()))
    )
    .last()
  const choiceSelector = 'input[type="radio"], input[type="checkbox"], select'
  const sizeControls = sizeHeading
    .parentsUntil('[itemscope][itemtype$="/Product"]')
    .filter((_i, el) => $(el).find(choiceSelector).length > 0)
    .first()
  const sizeLabels = sizeControls.find('label')
  const sourceSizes = [
    ...new Set(
      [
        ...sizeControls
          .find('select option:not([value=""])')
          .map((_i, el) => clean($(el).text()))
          .get(),
        ...sizeControls
          .find('input[type="radio"], input[type="checkbox"]')
          .map((_i, el) => {
            const input = $(el)
            const id = input.attr('id')
            const label = id
              ? sizeLabels.filter((_j, item) => $(item).attr('for') === id)
              : $()
            return clean(
              input.attr('aria-label') ||
                label.text() ||
                input.closest('label').text()
            )
          })
          .get()
      ].filter(Boolean)
    )
  ]
  const reviewSummary = product.find('.boxReview-score').first()
  const visibleReviewCount = nonnegativeInteger(
    clean(reviewSummary.find('p > strong').first().text())
  )
  const structuredReviewCount = nonnegativeInteger(
    prop('[itemprop="aggregateRating"] [itemprop="reviewCount"]')
  )
  const structuredRatingCount = nonnegativeInteger(
    prop('[itemprop="aggregateRating"] [itemprop="ratingCount"]')
  )
  const sourceReviewCount = visibleReviewCount ?? structuredReviewCount
  const visibleRating = clean(
    reviewSummary.find('p.title').first().text()
  ).match(/^(\d(?:[.,]\d+)?)\s*\/\s*5$/)?.[1]
  const rating =
    visibleRating ??
    prop('[itemprop="aggregateRating"] [itemprop="ratingValue"]')
  const parseRating = z.coerce.number().min(1).max(5)

  return {
    externalId,
    url,
    discoveredUrl: job.url,
    fetchedAt,
    name,
    brand,
    brandSlug: brand ? slugify(brand) : null,
    sku,
    breadcrumbs,
    breadcrumbUrls,
    ...classification,
    sourcePrice:
      (offer.children('[itemprop="priceCurrency"]').attr('content') === 'VND'
        ? optionalMoney(offerPrice)
        : null) ??
      markedVnd(
        product
          .find('.special-price .product-price')
          .first()
          .clone()
          .find('.bk-product-price')
          .remove()
          .end()
          .text()
      ),
    comparePrice:
      optionalMoney(comparePrice) ??
      markedVnd(product.find('.old-price .product-price-old').first().text()),
    availability:
      prop('[itemprop="availability"]', offer).split('/').at(-1) ||
      availabilityByLabel.get(
        fold(product.find('.tinh_trang_con_hang .a-stock').first().text())
      ) ||
      null,
    sourceInventoryQuantity: nonnegativeInteger(
      prop('[itemprop="inventoryLevel"] [itemprop="value"]', offer) ||
        prop('meta[itemprop="inventoryLevel"]', offer)
    ),
    sourceRating:
      (sourceReviewCount ?? structuredRatingCount ?? 0) > 0
        ? (parseRating.safeParse(rating.replace(',', '.')).data ?? null)
        : null,
    sourceReviewCount,
    sourceReviewCountEvidence:
      visibleReviewCount != null
        ? 'visible'
        : structuredReviewCount != null
          ? 'structured'
          : null,
    sourceRatingCount: structuredRatingCount,
    sourceDescription,
    imageUrl: [...gallery][0] ?? null,
    gallery: [...gallery],
    specs: [...specs.values()],
    variantHints,
    sourceSizes
  }
}

export type SourceProduct = ReturnType<typeof normalizeProduct>
export type ProductOutcome = Outcome & { product?: SourceProduct }

const variant = z.object({
  externalKey: text.max(80).regex(/^[a-zA-Z0-9._-]+$/),
  name: text.refine(safeText),
  price: positiveMoney,
  imageUrl: cdnImage,
  weight: positiveMoney,
  length: positiveMoney,
  width: positiveMoney,
  height: positiveMoney
})

export const approvedProduct = z
  .object({
    externalId: sourceId,
    url: sourcePage,
    slug: validSlug,
    name: text.refine(safeText),
    description: text.refine(safeText),
    brand: text.refine(safeText),
    brandSlug: validSlug,
    categorySlug: validSlug.refine((slug) => badmintonSlugs.has(slug), {
      message: 'Expected a mapped badminton category'
    }),
    categoryMappingNote: z.string().trim().min(8).optional(),
    singleVariantConfirmed: z.literal(true).optional(),
    imageUrl: cdnImage,
    specs: z.array(
      z.object({ field: text.refine(safeText), content: text.refine(safeText) })
    ),
    variants: z.array(variant).min(1)
  })
  .superRefine((row, context) => {
    if (
      new Set(row.variants.map(({ externalKey }) => externalKey.toLowerCase()))
        .size !== row.variants.length
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Duplicate external variant key',
        path: ['variants']
      })
    }
  })

export const manifestSchema = z
  .object({
    version: z.literal(1),
    scope: z.literal('badminton'),
    approval: z.literal('approved'),
    products: z.array(approvedProduct).min(1)
  })
  .superRefine(({ products }, context) => {
    for (const key of ['externalId', 'url', 'slug'] as const) {
      if (new Set(products.map((row) => row[key])).size !== products.length) {
        context.addIssue({
          code: 'custom',
          message: `Duplicate ${key}`,
          path: ['products']
        })
      }
    }
  })

export type ApprovedProduct = z.infer<typeof approvedProduct>
export const digest = (body: string) =>
  createHash('sha256').update(body).digest('hex')

const csvCell = (value: string | number | null) => {
  const text = String(value ?? '')
  const safe = /^[\s]*[=+@-]/.test(text) ? String.fromCharCode(39) + text : text
  return '"' + safe.replace(/"/g, '""') + '"'
}

export function buildReviewManifest(
  outcomes: ProductOutcome[],
  planned: number,
  hints = new Map<string, string | undefined>(),
  sourceCategoryPaths = new Map<string, Set<string>>()
) {
  const products = new Map<string, SourceProduct>()
  const canonicalIds = new Map<string, string>()
  const pathsBySource = new Map<string, Set<string>>()
  const duplicateUrls: {
    externalId: string
    url: string
    canonical: string
  }[] = []
  const conflicts = new Set<string>()
  const latest = new Map(outcomes.map((outcome) => [outcome.url, outcome]))
  for (const { url, product: outcome } of latest.values()) {
    if (!outcome) continue
    const product = {
      ...outcome,
      sourceRating: outcome.sourceReviewCountEvidence
        ? outcome.sourceRating
        : null,
      sourceReviewCount: outcome.sourceReviewCountEvidence
        ? outcome.sourceReviewCount
        : null,
      ...classifyCategory(outcome.breadcrumbs, hints.get(url))
    }
    const sourcePaths =
      pathsBySource.get(product.externalId) ?? new Set<string>()
    for (const path of product.breadcrumbUrls ?? []) sourcePaths.add(path)
    for (const path of sourceCategoryPaths.get(url) ?? []) sourcePaths.add(path)
    pathsBySource.set(product.externalId, sourcePaths)
    const existing = products.get(product.externalId)
    const canonicalId = canonicalIds.get(product.url)
    if (canonicalId && canonicalId !== product.externalId) {
      conflicts.add(canonicalId)
      conflicts.add(product.externalId)
    }
    if (existing) {
      duplicateUrls.push({
        externalId: product.externalId,
        url,
        canonical: existing.url
      })
      if (existing.scope !== product.scope) conflicts.add(product.externalId)
    } else {
      products.set(product.externalId, product)
      canonicalIds.set(product.url, product.externalId)
    }
  }
  const output = [...products.values()]
  const rows = output.map((row) => {
    const issues = [
      !row.brand && 'missing_brand',
      !row.categorySlug && 'category_mapping_needed',
      !row.sourcePrice && 'price_needs_review',
      !row.imageUrl && 'missing_image',
      (row.variantHints.length > 0 || row.sourceSizes?.length > 0) &&
        'verify_variants',
      conflicts.has(row.externalId) && 'conflicting_source_identity',
      'confirm_shipping_dimensions'
    ].filter(Boolean)
    return {
      ...row,
      sourceCategoryUrls: [...(pathsBySource.get(row.externalId) ?? [])],
      issues
    }
  })
  const importerRows = rows.filter(
    (row) => row.scope === 'badminton' && !conflicts.has(row.externalId)
  )
  return {
    rows: rows.filter(
      (row) => row.scope !== 'excluded' || conflicts.has(row.externalId)
    ),
    report: {
      discovered: planned,
      processed: latest.size,
      pending:
        Math.max(0, planned - latest.size) +
        [...latest.values()].filter((row) => row.status === 'retryable').length,
      statuses: Object.fromEntries(
        ['ok', 'missing', 'blocked', 'retryable'].map((status) => [
          status,
          [...latest.values()].filter((row) => row.status === status).length
        ])
      ),
      badminton: rows.filter(
        (row) => row.scope === 'badminton' && !conflicts.has(row.externalId)
      ).length,
      badmintonCoverage: {
        enriched: importerRows.filter((row) =>
          Object.hasOwn(row, 'sourceReviewCountEvidence')
        ).length,
        sourcePrice: importerRows.filter((row) => row.sourcePrice != null)
          .length,
        imageUrl: importerRows.filter((row) => row.imageUrl != null).length,
        availability: importerRows.filter((row) => row.availability != null)
          .length,
        sourceInventoryQuantity: importerRows.filter(
          (row) => row.sourceInventoryQuantity != null
        ).length,
        sourceRating: importerRows.filter((row) => row.sourceRating != null)
          .length,
        sourceReviewCount: importerRows.filter(
          (row) => row.sourceReviewCount != null
        ).length,
        productsWithReviews: importerRows.filter(
          (row) => (row.sourceReviewCount ?? 0) > 0
        ).length,
        sourceDescription: importerRows.filter(
          (row) => row.sourceDescription != null
        ).length,
        specs: importerRows.filter((row) => row.specs.length > 0).length,
        optionIds: importerRows.filter((row) =>
          row.variantHints.some((option) => option.optionId != null)
        ).length,
        optionPrices: importerRows.filter((row) =>
          row.variantHints.some((option) => option.displayedPrice != null)
        ).length,
        sizeOptions: importerRows.filter((row) => row.sourceSizes?.length > 0)
          .length,
        optionPriceRanges: importerRows.filter((row) =>
          row.variantHints.some((option) => option.displayedPriceRange != null)
        ).length,
        optionImages: importerRows.filter((row) =>
          row.variantHints.some((option) => option.imageUrl != null)
        ).length,
        variantSkus: importerRows.filter((row) =>
          row.variantHints.some((option) => option.sku != null)
        ).length
      },
      excluded: rows.filter(
        (row) => row.scope === 'excluded' && !conflicts.has(row.externalId)
      ).length,
      review: rows.filter(
        (row) => row.scope === 'review' || conflicts.has(row.externalId)
      ).length,
      duplicates: duplicateUrls
    },
    csv:
      [
        [
          'source_id',
          'name',
          'brand',
          'category',
          'scope',
          'source_price_vnd',
          'source_url',
          'image_url',
          'review_issues'
        ],
        ...rows.map((row) => [
          row.externalId,
          row.name,
          row.brand,
          row.categorySlug,
          row.scope,
          row.sourcePrice,
          row.url,
          row.imageUrl,
          row.issues.join('|')
        ])
      ]
        .map((line) => line.map(csvCell).join(','))
        .join('\n') + '\n',
    draft: {
      version: 1,
      scope: 'badminton',
      approval: 'pending',
      products: importerRows.map((row) => ({
        externalId: row.externalId,
        url: row.url,
        slug: new URL(row.url).pathname.slice(1).replace(/\.html$/, ''),
        name: row.name,
        description: '',
        brand: row.brand,
        brandSlug: row.brandSlug,
        categorySlug: row.categorySlug,
        imageUrl: row.imageUrl,
        specs: row.specs,
        variants: [],
        review: row.issues
      }))
    }
  }
}
