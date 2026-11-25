/* eslint-disable no-console */
import { PrismaClient, Role, ShopStatus, StockTransactionType } from '@prisma/client'

const prisma = new PrismaClient()

const BRANDS = [
  { name: 'Yonex', slug: 'yonex' },
  { name: 'Victor', slug: 'victor' },
  { name: 'Li-Ning', slug: 'li-ning' },
  { name: 'Mizuno', slug: 'mizuno' },
  { name: 'Kumpoo', slug: 'kumpoo' }
]

const CATEGORIES = [
  {
    name: 'Vợt cầu lông',
    slug: 'vot-cau-long',
    description: 'Vợt cầu lông tấn công, công thủ toàn diện và phản tạt'
  },
  {
    name: 'Giày cầu lông',
    slug: 'giay-cau-long',
    description: 'Giày thi đấu sân thảm bám sân và giảm chấn chuyên dụng'
  },
  {
    name: 'Quần áo cầu lông',
    slug: 'quan-ao-cau-long',
    description: 'Áo thi đấu và quần short thoáng khí co giãn'
  },
  {
    name: 'Quả cầu lông',
    slug: 'qua-cau-long',
    description: 'Ống cầu lông lông vũ tự nhiên và cầu tập luyện'
  },
  {
    name: 'Cước & Quấn cán',
    slug: 'cuoc-quan-can',
    description: 'Dây cước đan vợt trợ lực, kiểm soát và quấn cán chống trượt'
  },
  {
    name: 'Túi & Phụ kiện',
    slug: 'tui-phu-kien',
    description: 'Bao vợt 2 ngăn, balo thể thao, vớ và băng cổ tay'
  }
]

const BADMINTON_PRODUCTS = [
  {
    sku: 'NC-YNX-100ZZ',
    name: 'Yonex Astrox 100ZZ Kurenai',
    slug: 'yonex-astrox-100zz-kurenai',
    description:
      'Vợt thiên công cao cấp với thân siêu cứng Hyper Slim Shaft và đầu nặng cho cú smash uy lực.',
    thumbnailUrl: '/images/hero-racket.jpg',
    brandSlug: 'yonex',
    categorySlug: 'vot-cau-long',
    rating: 4.9,
    sold: 84,
    specs: [
      { field: 'Trọng lượng / Cán', content: '3U / 4U - G5' },
      { field: 'Điểm cân bằng', content: '301 mm (Nặng đầu)' },
      { field: 'Độ cứng thân vợt', content: 'Siêu cứng' },
      { field: 'Mức căng tối đa', content: '28 lbs (12.5 kg)' }
    ],
    variants: [
      {
        sku: 'YNX-100ZZ-4UG5',
        name: '4U-G5 Kurenai',
        price: 4650000,
        discount: 8,
        weight: 83,
        stock: 18
      },
      {
        sku: 'YNX-100ZZ-3UG5',
        name: '3U-G5 Kurenai',
        price: 4750000,
        discount: 5,
        weight: 88,
        stock: 10
      }
    ]
  },
  {
    sku: 'NC-VCT-ARS90K',
    name: 'Victor Auraspeed 90K II',
    slug: 'victor-auraspeed-90k-ii',
    description:
      'Vợt tốc độ cao cho đánh đôi phản tạt, khung khí động học giảm lực cản và phục hồi nhanh.',
    thumbnailUrl: '/images/hero-racket.jpg',
    brandSlug: 'victor',
    categorySlug: 'vot-cau-long',
    rating: 4.8,
    sold: 62,
    specs: [
      { field: 'Trọng lượng / Cán', content: '4U - G5' },
      { field: 'Điểm cân bằng', content: '295 mm (Công thủ toàn diện)' },
      { field: 'Độ cứng thân vợt', content: 'Cứng trung bình' },
      { field: 'Mức căng tối đa', content: '30 lbs (13.5 kg)' }
    ],
    variants: [
      {
        sku: 'VCT-90K2-4UG5',
        name: '4U-G5 Midnight',
        price: 3890000,
        discount: 10,
        weight: 84,
        stock: 22
      }
    ]
  },
  {
    sku: 'NC-LN-AXF90',
    name: 'Li-Ning Axforce 90 Dragon Max',
    slug: 'li-ning-axforce-90-dragon-max',
    description:
      'Khung vợt carbon độ đàn hồi cao tối ưu lực đập cầu, ổn định khi phòng thủ tốc độ.',
    thumbnailUrl: '/images/hero-racket.jpg',
    brandSlug: 'li-ning',
    categorySlug: 'vot-cau-long',
    rating: 4.7,
    sold: 45,
    specs: [
      { field: 'Trọng lượng / Cán', content: '4U - G5' },
      { field: 'Điểm cân bằng', content: '302 mm (Nặng đầu)' },
      { field: 'Độ cứng thân vợt', content: 'Cứng' },
      { field: 'Mức căng tối đa', content: '30 lbs (13.5 kg)' }
    ],
    variants: [
      {
        sku: 'LN-AXF90-4UG5',
        name: '4U-G5 Dragon Blue',
        price: 4190000,
        discount: 5,
        weight: 83,
        stock: 14
      }
    ]
  },
  {
    sku: 'NC-YNX-65Z3',
    name: 'Yonex Power Cushion 65 Z3',
    slug: 'yonex-power-cushion-65-z3',
    description:
      'Giày cầu lông toàn diện chuẩn thi đấu với đệm Power Cushion+ hấp thụ xung lực và đế Radial Blade.',
    thumbnailUrl: '/images/shoes-gear.jpg',
    brandSlug: 'yonex',
    categorySlug: 'giay-cau-long',
    rating: 4.9,
    sold: 112,
    specs: [
      { field: 'Đế giữa', content: 'Power Cushion+ / Feather Bounce' },
      { field: 'Đế ngoài', content: 'Cao su chống trượt Radial Blade' },
      { field: 'Form giày', content: 'Tiêu chuẩn 3E' }
    ],
    variants: [
      {
        sku: 'YNX-65Z3-41',
        name: 'Trắng / Navy - Size 41',
        price: 2890000,
        discount: 7,
        weight: 310,
        stock: 16
      },
      {
        sku: 'YNX-65Z3-42',
        name: 'Trắng / Navy - Size 42',
        price: 2890000,
        discount: 7,
        weight: 320,
        stock: 20
      }
    ]
  },
  {
    sku: 'NC-YNX-BG65TI',
    name: 'Cước Yonex BG65 Titanium + Ống cầu AS-30',
    slug: 'cuoc-yonex-bg65-titanium',
    description:
      'Dây cước phủ Titanium cho âm thanh nổ cầu chắc chắn, độ bền cao phù hợp cả tập luyện và thi đấu.',
    thumbnailUrl: '/images/shoes-gear.jpg',
    brandSlug: 'yonex',
    categorySlug: 'cuoc-quan-can',
    rating: 4.8,
    sold: 230,
    specs: [
      { field: 'Đường kính sợi', content: '0.70 mm' },
      { field: 'Tính chất', content: 'Bền bỉ, tiếng nổ sắc nét' },
      { field: 'Chiều dài', content: '10 m' }
    ],
    variants: [
      {
        sku: 'YNX-BG65TI-WHT',
        name: 'Trắng ngọc',
        price: 165000,
        discount: 0,
        weight: 25,
        stock: 120
      }
    ]
  },
  {
    sku: 'NC-KMP-K520PRO',
    name: 'Kumpoo Power Control K520 Pro',
    slug: 'kumpoo-power-control-k520-pro',
    description:
      'Vợt quốc dân dễ thuần cho người mới chơi và phong trào, thân dẻo trợ lực tốt.',
    thumbnailUrl: '/images/hero-racket.jpg',
    brandSlug: 'kumpoo',
    categorySlug: 'vot-cau-long',
    rating: 4.7,
    sold: 195,
    specs: [
      { field: 'Trọng lượng / Cán', content: '4U - G5' },
      { field: 'Điểm cân bằng', content: '290 mm (Cân bằng)' },
      { field: 'Độ cứng thân vợt', content: 'Trung bình dẻo' },
      { field: 'Mức căng tối đa', content: '28 lbs (12.5 kg)' }
    ],
    variants: [
      {
        sku: 'KMP-K520P-WHT',
        name: '4U-G5 Trắng',
        price: 590000,
        discount: 5,
        weight: 82,
        stock: 35
      }
    ]
  }
]

async function main() {
  console.log('Seeding NexCart Badminton single-shop database...')

  let shop = await prisma.shop.findFirst({
    where: { isDeleted: false },
    include: { address: true }
  })

  if (!shop) {
    shop = await prisma.shop.create({
      data: {
        name: 'NexCart Badminton Official',
        description:
          'Cửa hàng dụng cụ cầu lông chính hãng - vợt, giày thi đấu, cước đan và phụ kiện chuẩn thông số.',
        phone: '1900 6868',
        status: ShopStatus.ACTIVE,
        address: {
          create: {
            label: 'COMPANY',
            address: '120 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh',
            provinceId: 202,
            districtId: 1444,
            wardCode: '20314',
            isDefault: true
          }
        }
      },
      include: { address: true }
    })
  }

  await prisma.user.upsert({
    where: { clerkId: 'seed_admin_nexcart' },
    update: { role: Role.ADMIN, name: 'Shop Admin' },
    create: {
      clerkId: 'seed_admin_nexcart',
      email: 'admin@nexcart.vn',
      name: 'Shop Admin',
      role: Role.ADMIN
    }
  })

  const buyerUser = await prisma.user.upsert({
    where: { clerkId: 'seed_buyer_nexcart' },
    update: { role: Role.BUYER, name: 'Nguyễn Minh Quân' },
    create: {
      clerkId: 'seed_buyer_nexcart',
      email: 'buyer@nexcart.vn',
      name: 'Nguyễn Minh Quân',
      role: Role.BUYER
    }
  })

  const buyer = await prisma.buyer.upsert({
    where: { userId: buyerUser.id },
    update: { name: 'Nguyễn Minh Quân' },
    create: {
      userId: buyerUser.id,
      name: 'Nguyễn Minh Quân'
    }
  })

  const existingAddr = await prisma.address.findFirst({
    where: { buyerId: buyer.id }
  })
  if (!existingAddr) {
    await prisma.address.create({
      data: {
        buyerId: buyer.id,
        label: 'HOME',
        address: '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
        provinceId: 202,
        districtId: 1442,
        wardCode: '20101',
        isDefault: true
      }
    })
  }

  const brandMap = new Map<string, number>()
  for (const b of BRANDS) {
    const brand = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { name: b.name, isDeleted: false },
      create: { name: b.name, slug: b.slug }
    })
    brandMap.set(b.slug, brand.id)
  }

  const categoryMap = new Map<string, number>()
  for (const c of CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, isDeleted: false },
      create: {
        name: c.name,
        slug: c.slug,
        description: c.description,
        isLeaf: true
      }
    })
    categoryMap.set(c.slug, category.id)
  }

  for (const item of BADMINTON_PRODUCTS) {
    const brandId = brandMap.get(item.brandSlug)!
    const categoryId = categoryMap.get(item.categorySlug)!

    const existingProduct = await prisma.product.findUnique({
      where: { slug: item.slug },
      include: { productVariants: true }
    })

    if (!existingProduct) {
      const created = await prisma.product.create({
        data: {
          sku: item.sku,
          name: item.name,
          slug: item.slug,
          description: item.description,
          thumbnailUrl: item.thumbnailUrl,
          rating: item.rating,
          sold: item.sold,
          brandId,
          categoryId,
          specifications: {
            create: item.specs.map((s) => ({
              field: s.field,
              content: s.content
            }))
          },
          productVariants: {
            create: item.variants.map((v) => ({
              sku: v.sku,
              name: v.name,
              price: v.price,
              discount: v.discount,
              imageUrl: item.thumbnailUrl,
              weight: v.weight,
              length: 68,
              width: 24,
              height: 4,
              shopProductVariants: {
                create: {
                  shopId: shop.id,
                  stockQuantity: v.stock,
                  soldQuantity: 0
                }
              }
            }))
          }
        },
        include: { productVariants: true }
      })

      for (const variant of item.variants) {
        const inv = await prisma.inventoryItem.upsert({
          where: { sku: variant.sku },
          update: {},
          create: {
            productId: String(created.id),
            sku: variant.sku,
            quantity: variant.stock,
            reserved: 0,
            location: 'KHO-HCM-01'
          }
        })
        await prisma.stockTransaction.create({
          data: {
            inventoryItemId: inv.id,
            type: StockTransactionType.INBOUND,
            delta: variant.stock,
            reason: 'Initial badminton seed stock'
          }
        })
      }
    }
  }

  console.log('Seed completed cleanly for shop:', shop.name)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
