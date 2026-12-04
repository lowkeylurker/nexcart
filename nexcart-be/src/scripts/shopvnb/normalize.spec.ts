import {
  approvedImage,
  buildReviewManifest,
  classifyCategory,
  normalizeProduct
} from './normalize'

const url = 'https://shopvnb.com/vot-a.html'
const fixture = (category: string, label = 'Vợt A') => `
  <link rel="canonical" href="${url}">
  <ol itemtype="https://schema.org/BreadcrumbList"><li><a itemprop="item"><span itemprop="name">${category}</span></a></li></ol>
  <section itemscope itemtype="https://schema.org/Product">
    <meta itemprop="productID" content="21">
    <h1>${label}</h1><div itemprop="brand"><meta itemprop="name" content="Yonex"></div>
    <meta itemprop="sku" content="VNB21">
    <meta itemprop="image" content="https://shopvnb.com//uploads/gallery/vot-a.webp">
    <div itemprop="offers">
      <meta itemprop="price" content="900000"><meta itemprop="priceCurrency" content="VND">
      <div itemtype="https://schema.org/PriceSpecification"><meta itemprop="price" content="1000000"></div>
    </div>
    <div class="reprelst"><div class="item" data-sku="VNB21-G5" data-variant-id="25" data-price="910000"><span class="rname">G5</span></div></div>
    <div id="tab_thong_so"><table><tr><td>Trọng lượng:</td><td>4U</td></tr></table></div>
  </section>
`
describe('ShopVNB catalog normalization', () => {
  it('uses category evidence and keeps unknown categories in review', () => {
    expect(classifyCategory(['Túi vợt cầu lông']).categorySlug).toBe(
      'tui-phu-kien'
    )
    expect(classifyCategory(['Giày cầu lông']).categorySlug).toBe(
      'giay-cau-long'
    )
    expect(classifyCategory(['Quả cầu lông']).categorySlug).toBe('qua-cau-long')
    expect(
      classifyCategory(['Phụ kiện cầu lông', 'Cước đan vợt cầu lông'])
        .categorySlug
    ).toBe('cuoc-quan-can')
    expect(classifyCategory(['Giày Tennis']).scope).toBe('excluded')
    expect(classifyCategory(['Giày Tennis'], 'Giày cầu lông').scope).toBe(
      'review'
    )
    expect(classifyCategory(['Giày'], 'Giày cầu lông').scope).toBe('badminton')
    expect(classifyCategory(['Giày']).scope).toBe('review')
  })

  it('keeps offer and comparison prices apart, preserves SKU evidence and accepts the VNB CDN image', () => {
    const product = normalizeProduct(
      fixture('Giày cầu lông'),
      { url },
      '2026-12-03'
    )
    expect(product).toMatchObject({
      externalId: '21',
      scope: 'badminton',
      sourcePrice: 900000,
      comparePrice: 1000000,
      availability: null,
      imageUrl: 'https://cdn.shopvnb.com/uploads/gallery/vot-a.webp',
      variantHints: [
        { label: 'G5', externalId: '25', sku: 'VNB21-G5', price: 910000 }
      ],
      specs: [{ field: 'Trọng lượng', content: '4U' }]
    })
    expect(
      normalizeProduct(
        fixture('Vợt cầu lông').replace('900000', 'Liên hệ'),
        { url },
        ''
      ).sourcePrice
    ).toBeNull()
    expect(
      approvedImage('https://other.example/uploads/gallery/vot-a.webp', url)
    ).toBeNull()
  })

  it('deduplicates source IDs while withholding conflicting classifications from the draft', () => {
    const product = normalizeProduct(fixture('Vợt cầu lông'), { url }, '')
    const result = buildReviewManifest(
      [
        { url, status: 'ok', fetchedAt: '', product },
        { url: url + '?cn=1', status: 'ok', fetchedAt: '', product }
      ],
      3
    )
    expect(result.rows).toHaveLength(1)
    expect(result.report.duplicates).toHaveLength(1)
    expect(result.report.pending).toBe(1)
    expect(result.draft.products[0].variants).toEqual([])
    const excluded = normalizeProduct(fixture('Vợt Pickleball'), { url }, '')
    expect(
      buildReviewManifest(
        [{ url, status: 'ok', fetchedAt: '', product: excluded }],
        1
      ).rows
    ).toEqual([])
  })

  it('extracts public source fields without treating option IDs as variant SKUs', () => {
    const html = fixture('Vợt cầu lông').replace(
      '</section>',
      `<div itemprop="aggregateRating">
        <meta itemprop="ratingValue" content="4,8">
        <meta itemprop="reviewCount" content="12">
      </div>
      <div class="tinh_trang_con_hang"><span class="a-stock">Còn hàng</span></div>
      <input name="quantity" value="1">
      <div class="reprelst">
        <bt class="item" onclick="return ChonPhienBan_2('01_mau','7004');">
          <label class="rname">Đen</label><strong class="price">369.000 ₫</strong>
        </bt>
      </div>
      <div data-field="bai_viet">
        <p>Thân vợt: Graphite</p>
        <script>ignored()</script>
      </div></section>`
    )
    expect(normalizeProduct(html, { url }, '')).toMatchObject({
      availability: 'InStock',
      sourceInventoryQuantity: null,
      sourceRating: 4.8,
      sourceReviewCount: 12,
      sourceRatingCount: null,
      sourceDescription: 'Thân vợt: Graphite',
      specs: [
        { field: 'Trọng lượng', content: '4U' },
        { field: 'Thân vợt', content: 'Graphite' }
      ],
      variantHints: [
        { label: 'G5', externalId: '25', sku: 'VNB21-G5', price: 910000 },
        {
          label: 'Đen',
          externalId: null,
          sku: null,
          price: null,
          optionGroup: '01_mau',
          optionId: '7004',
          displayedPrice: 369000
        }
      ]
    })
    expect(
      normalizeProduct(fixture('Vợt cầu lông'), { url }, '')
    ).toMatchObject({
      sourceReviewCount: null,
      sourceRating: null,
      sourceInventoryQuantity: null
    })
  })

  it('exports size labels and option media and price ranges as review evidence', () => {
    const html = fixture('Giày cầu lông').replace(
      '</section>',
      `<div class="reprelst">
        <bt class="item" onclick="return ChonPhienBan_2('01_mau','4427');">
          <label class="rname">Trắng đen</label>
          <img data-src="/uploads/gallery/trang-den.webp" src="/placeholder.svg">
          <strong class="price">1.850.000 - 2.375.000 ₫</strong>
        </bt>
        <bt class="item" onclick="return ChonPhienBan_2('01_mau','4428');">
          <label class="rname">Đen</label>
          <img src="https://other.example/uploads/gallery/den.webp">
          <strong class="price">2.500.000 – 2.100.000 ₫</strong>
        </bt>
      </div>
      <div>
        <div>Chọn [Size]:</div>
        <label><input type="radio" name="size" value="12345">36</label>
        <input type="radio" name="size" id="size37" value="12346">
        <label for="size37">37</label>
      </div>
      <label><input type="checkbox">Quà tặng</label>
      </section>`
    )
    const product = normalizeProduct(html, { url }, '')
    expect(product.sourceSizes).toEqual(['36', '37'])
    expect(product.variantHints.slice(1)).toMatchObject([
      {
        label: 'Trắng đen',
        optionId: '4427',
        sku: null,
        displayedPrice: null,
        displayedPriceRange: { min: 1850000, max: 2375000 },
        imageUrl: 'https://cdn.shopvnb.com/uploads/gallery/trang-den.webp'
      },
      { label: 'Đen', displayedPriceRange: null, imageUrl: null }
    ])
    const legacy = normalizeProduct(fixture('Giày cầu lông'), { url }, '')
    legacy.externalId = '22'
    legacy.url = 'https://shopvnb.com/vot-b.html'
    Reflect.deleteProperty(legacy, 'sourceSizes')
    const result = buildReviewManifest(
      [
        { url, status: 'ok', fetchedAt: '', product },
        { url: legacy.url, status: 'ok', fetchedAt: '', product: legacy }
      ],
      2
    )
    expect(result.report.badmintonCoverage).toMatchObject({
      sizeOptions: 1,
      optionPriceRanges: 1,
      optionImages: 1
    })
    expect(result.draft.products[0].variants).toEqual([])
  })

  it('suppresses default structured stars when the visible summary shows zero reviews', () => {
    const html = fixture('Vợt cầu lông').replace(
      '</section>',
      `<div itemprop="aggregateRating">
        <meta itemprop="ratingValue" content="5">
        <meta itemprop="reviewCount" content="1">
      </div>
      <div class="boxReview-score">
        <p class="title">5.0/5</p>
        <p><strong>0</strong> đánh giá và nhận xét</p>
      </div></section>`
    )
    expect(normalizeProduct(html, { url }, '')).toMatchObject({
      sourceRating: null,
      sourceReviewCount: 0,
      sourceReviewCountEvidence: 'visible'
    })
  })

  it('keeps description text and only reads quantity and availability from the selected offer', () => {
    const html = fixture('Vợt cầu lông').replace(
      '</section>',
      `<div itemprop="offers">
        <link itemprop="availability" href="https://schema.org/InStock">
        <meta itemprop="inventoryLevel" content="12">
      </div>
      <div data-field="bai_viet">Thông tin <div>chi tiết</div></div>
      </section>`
    )
    expect(normalizeProduct(html, { url }, '')).toMatchObject({
      sourcePrice: 900000,
      sourceDescription: 'Thông tin chi tiết',
      availability: null,
      sourceInventoryQuantity: null
    })
  })
})
